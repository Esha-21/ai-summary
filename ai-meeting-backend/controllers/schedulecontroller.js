// ─────────────────────────────────────────────────────────────────────────────
// schedulecontroller.js
// Handles creating and managing scheduled meetings
// ─────────────────────────────────────────────────────────────────────────────

const { v4: uuidv4 } = require("uuid");
const ScheduledMeeting = require("../models/scheduledMeeting");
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

// PUT /api/schedule/:id/start — mark meeting as ongoing
const startMeeting = async (req, res) => {
    try {
        const meeting = await ScheduledMeeting.findByIdAndUpdate(
            req.params.id,
            { status: "ongoing" },
            { new: true }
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
            { new: true }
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
    startMeeting,
    completeMeeting,
    deleteScheduledMeeting,
};
