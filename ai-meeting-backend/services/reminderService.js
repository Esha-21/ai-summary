// ─────────────────────────────────────────────────────────────────────────────
// services/reminderService.js
// Cron job: send email reminders 10 minutes before scheduled meetings
// ─────────────────────────────────────────────────────────────────────────────

const cron = require("node-cron");
const nodemailer = require("nodemailer");
const ScheduledMeeting = require("../models/scheduledMeeting");

// ── Nodemailer transporter ───────────────────────────────────────────────────
// For Gmail: use EMAIL_USER + EMAIL_PASS (App Password, not your Gmail password)
// For Mailtrap (dev/demo): replace host/port/auth with Mailtrap credentials
const createTransporter = () => {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.warn("[Reminder] EMAIL_USER or EMAIL_PASS not set — emails disabled");
        return null;
    }

    return nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });
};

// ── Email builder ────────────────────────────────────────────────────────────
const buildEmailHtml = (meeting) => {
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const joinLink = `${frontendUrl}/room/${meeting.roomId}`;
    const formattedTime = new Date(meeting.scheduledAt).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "full",
        timeStyle: "short",
    });

    return `
    <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:560px;margin:0 auto;background:#0a0b0f;color:#f1f5f9;border-radius:12px;overflow:hidden;">
      <div style="background:linear-gradient(135deg,#3b82f6,#8b5cf6);padding:32px 28px;">
        <h1 style="margin:0;font-size:22px;font-weight:700;letter-spacing:-0.3px;">⏰ Meeting Starting Soon</h1>
        <p style="margin:8px 0 0;opacity:0.85;font-size:14px;">Your meeting begins in ~10 minutes</p>
      </div>
      <div style="padding:28px;">
        <p style="font-size:13px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:6px;">Meeting</p>
        <p style="font-size:20px;font-weight:700;margin:0 0 20px;">${meeting.title}</p>

        <p style="font-size:13px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:6px;">Scheduled At</p>
        <p style="font-size:15px;margin:0 0 24px;">${formattedTime}</p>

        <a href="${joinLink}" style="display:inline-block;background:linear-gradient(135deg,#3b82f6,#8b5cf6);color:white;text-decoration:none;padding:14px 28px;border-radius:8px;font-weight:600;font-size:15px;">
          Join Meeting →
        </a>

        <p style="margin-top:24px;font-size:12px;color:#64748b;">
          Or copy this link: <span style="color:#3b82f6;">${joinLink}</span>
        </p>
      </div>
      <div style="padding:16px 28px;border-top:1px solid rgba(255,255,255,0.06);">
        <p style="margin:0;font-size:11px;color:#475569;">Sent by MeetAI · AI-Powered Meeting Platform</p>
      </div>
    </div>
  `;
};

// ── Reminder sender ──────────────────────────────────────────────────────────
const sendReminders = async () => {
    try {
        const now = new Date();
        const windowEnd = new Date(now.getTime() + 10 * 60 * 1000); // now + 10 min

        // Find meetings that start within the next 10 minutes and haven't been reminded
        const meetings = await ScheduledMeeting.find({
            status: "scheduled",
            reminderSent: false,
            scheduledAt: { $gte: now, $lte: windowEnd },
        });

        if (meetings.length === 0) return;

        const transporter = createTransporter();

        for (const meeting of meetings) {
            if (meeting.invitedEmails.length === 0) {
                // No emails to send — just mark reminded so we don't keep checking
                await ScheduledMeeting.findByIdAndUpdate(meeting._id, { reminderSent: true });
                continue;
            }

            if (transporter) {
                try {
                    await transporter.sendMail({
                        from: `"MeetAI" <${process.env.EMAIL_USER}>`,
                        to: meeting.invitedEmails.join(", "),
                        subject: `⏰ Reminder: "${meeting.title}" starts in 10 minutes`,
                        html: buildEmailHtml(meeting),
                    });
                    console.log(`[Reminder] Email sent for meeting "${meeting.title}" → ${meeting.invitedEmails.join(", ")}`);
                } catch (emailErr) {
                    console.error(`[Reminder] Failed to send email for "${meeting.title}":`, emailErr.message);
                    // Do NOT set reminderSent so it retries next minute
                    continue;
                }
            } else {
                // No transporter — log the reminder (dev mode fallback)
                const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
                console.log(`[Reminder DEV] "${meeting.title}" starts soon. Join: ${frontendUrl}/room/${meeting.roomId}`);
            }

            // Mark as reminded (idempotency guard — prevent duplicate sends)
            await ScheduledMeeting.findByIdAndUpdate(meeting._id, { reminderSent: true });
        }
    } catch (error) {
        console.error("[Reminder] Cron error:", error.message);
    }
};

// ── Initialize cron job ──────────────────────────────────────────────────────
const initReminderService = () => {
    // Runs every minute: "* * * * *"
    cron.schedule("* * * * *", sendReminders);
    console.log("[Reminder] 10-minute meeting reminder cron started ✓");
};

module.exports = { initReminderService };
