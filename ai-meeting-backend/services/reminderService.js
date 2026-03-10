// ─────────────────────────────────────────────────────────────────────────────
// services/reminderService.js
// Cron job: send email reminders 10 minutes before scheduled meetings
// ─────────────────────────────────────────────────────────────────────────────

const cron = require("node-cron");
const ScheduledMeeting = require("../models/scheduledMeeting");
const { sendReminderEmail } = require("./emailService");

const sendReminders = async () => {
    try {
        const now = new Date();
        const windowStart = new Date(now.getTime() + 9 * 60 * 1000);
        const windowEnd = new Date(now.getTime() + 11 * 60 * 1000);

        const meetings = await ScheduledMeeting.find({
            status: "scheduled",
            reminderSent: false,
            scheduledAt: { $gte: windowStart, $lte: windowEnd },
        });

        if (meetings.length === 0) return;

        for (const meeting of meetings) {
            if (meeting.invitedEmails.length === 0) {
                await ScheduledMeeting.findByIdAndUpdate(meeting._id, { reminderSent: true });
                continue;
            }

            try {
                await sendReminderEmail(meeting);
            } catch (emailErr) {
                console.error(`[Reminder] Failed for "${meeting.title}":`, emailErr.message);
                continue;
            }

            await ScheduledMeeting.findByIdAndUpdate(meeting._id, { reminderSent: true });
        }
    } catch (error) {
        console.error("[Reminder] Cron error:", error.message);
    }
};

const initReminderService = () => {
    cron.schedule("* * * * *", sendReminders);
    console.log("[Reminder] 10-minute meeting reminder cron started ✓");
};

module.exports = { initReminderService };
