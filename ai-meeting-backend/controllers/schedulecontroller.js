// ─────────────────────────────────────────────────────────────────────────────
// schedulecontroller.js
// Handles creating and managing scheduled meetings
// ─────────────────────────────────────────────────────────────────────────────

const { v4: uuidv4 } = require("uuid");
const ScheduledMeeting = require("../models/scheduledMeeting");
const Meeting = require("../models/meeting");
const { sendInvitationEmail } = require("../services/emailService");

// POST /api/schedule — create a new scheduled meeting
const scheduleMeeting = async (req, res) => {
    try {
        const { title, scheduledAt, invitedEmails } = req.body;

        if (!title || !scheduledAt) {
            return res.status(400).json({ message: "Title and scheduledAt are required" });
        }

        const meetingDate = new Date(scheduledAt);
        if (isNaN(meetingDate) || meetingDate <= new Date()) {
            return res.status(400).json({ message: "scheduledAt must be a valid future date" });
        }

        // Generate a short unique room ID
        const roomId = uuidv4().substring(0, 8);

        const meeting = await ScheduledMeeting.create({
            title: title.trim(),
            roomId,
            scheduledAt: meetingDate,
            invitedEmails: Array.isArray(invitedEmails) ? invitedEmails : [],
            status: "scheduled",
            reminderSent: false,
        });

        // Send invitation email immediately (non-blocking)
        sendInvitationEmail(meeting).catch((err) =>
            console.error("[Email] Invitation failed:", err.message)
        );

        res.status(201).json(meeting);
    } catch (error) {
        console.error("scheduleMeeting error:", error);
        res.status(500).json({ message: "Error scheduling meeting" });
    }
};

// GET /api/schedule — list all scheduled meetings (newest first)
const getScheduledMeetings = async (req, res) => {
    try {
        const meetings = await ScheduledMeeting.find().sort({ scheduledAt: 1 });
        res.json(meetings);
    } catch (error) {
        res.status(500).json({ message: "Error fetching scheduled meetings" });
    }
};

// GET /api/schedule/upcoming — only future / ongoing meetings (for dashboard widget)
const getUpcomingMeetings = async (req, res) => {
    try {
        const meetings = await ScheduledMeeting.find({
            status: { $in: ["scheduled", "ongoing"] },
        }).sort({ scheduledAt: 1 }).limit(10);
        res.json(meetings);
    } catch (error) {
        res.status(500).json({ message: "Error fetching upcoming meetings" });
    }
};

// GET /api/schedule/notifications - combined reminder + summary notifications
const getNotifications = async (req, res) => {
    try {
        const now = new Date();
        const next24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

        const [upcomingMeetings, recentMeetings] = await Promise.all([
            ScheduledMeeting.find({
                status: { $in: ["scheduled", "ongoing"] },
                scheduledAt: { $gte: now, $lte: next24Hours },
            })
                .sort({ scheduledAt: 1 })
                .limit(6),
            Meeting.find({
                createdAt: { $gte: last7Days },
            })
                .sort({ createdAt: -1 })
                .limit(6),
        ]);

        const scheduledNotifications = upcomingMeetings.map((meeting) => {
            const minsUntil = Math.max(0, Math.round((new Date(meeting.scheduledAt) - now) / 60000));
            const startsSoon = minsUntil <= 15;

            return {
                id: `scheduled-${meeting._id}`,
                type: meeting.status === "ongoing" ? "live" : "scheduled",
                color: meeting.status === "ongoing" ? "#10B981" : "#2D8CFF",
                msg: meeting.status === "ongoing"
                    ? `${meeting.title} is live now`
                    : startsSoon
                        ? `${meeting.title} starts in ${minsUntil} min`
                        : `${meeting.title} is scheduled`,
                time: new Date(meeting.scheduledAt).toISOString(),
                to: "/scheduled",
                createdAt: new Date(meeting.scheduledAt).toISOString(),
            };
        });

        const summaryNotifications = recentMeetings.map((meeting) => ({
            id: `summary-${meeting._id}`,
            type: "summary",
            color: "#10B981",
            msg: `AI summary ready for ${meeting.title}`,
            time: new Date(meeting.createdAt).toISOString(),
            to: `/meetings/${meeting._id}`,
            createdAt: new Date(meeting.createdAt).toISOString(),
        }));

        const notifications = [...scheduledNotifications, ...summaryNotifications]
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 8);

        res.json(notifications);
    } catch (error) {
        console.error("getNotifications error:", error);
        res.status(500).json({ message: "Error fetching notifications" });
    }
};

// PUT /api/schedule/:id/start — mark meeting as ongoing
const startMeeting = async (req, res) => {
    try {
        const meeting = await ScheduledMeeting.findByIdAndUpdate(
            req.params.id,
            { status: "ongoing" },
            { returnDocument: "after" }
        );
        if (!meeting) return res.status(404).json({ message: "Meeting not found" });
        res.json(meeting);
    } catch (error) {
        res.status(500).json({ message: "Error starting meeting" });
    }
};

// PUT /api/schedule/:id/complete — mark meeting as completed
const completeMeeting = async (req, res) => {
    try {
        const { summaryMeetingId } = req.body;
        const meeting = await ScheduledMeeting.findByIdAndUpdate(
            req.params.id,
            { status: "completed", ...(summaryMeetingId && { summaryMeetingId }) },
            { returnDocument: "after" }
        );
        if (!meeting) return res.status(404).json({ message: "Meeting not found" });
        res.json(meeting);
    } catch (error) {
        res.status(500).json({ message: "Error completing meeting" });
    }
};

// DELETE /api/schedule/:id
const deleteScheduledMeeting = async (req, res) => {
    try {
        const meeting = await ScheduledMeeting.findByIdAndDelete(req.params.id);
        if (!meeting) return res.status(404).json({ message: "Meeting not found" });
        res.json({ message: "Scheduled meeting deleted" });
    } catch (error) {
        res.status(500).json({ message: "Error deleting meeting" });
    }
};

module.exports = {
    scheduleMeeting,
    getScheduledMeetings,
    getUpcomingMeetings,
    getNotifications,
    startMeeting,
    completeMeeting,
    deleteScheduledMeeting,
};
