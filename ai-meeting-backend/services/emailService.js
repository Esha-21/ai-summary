// ─────────────────────────────────────────────────────────────────────────────
// services/emailService.js
// Shared nodemailer transporter + professional email templates
// ─────────────────────────────────────────────────────────────────────────────

const nodemailer = require("nodemailer");

// ── Transporter ───────────────────────────────────────────────────────────────
const createTransporter = () => {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.warn("[Email] EMAIL_USER or EMAIL_PASS not set — emails disabled");
        return null;
    }
    return nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 587,
        secure: false,
        family: 4, // force IPv4 — Render free tier blocks IPv6 SMTP
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });
};

// ── Shared helpers ────────────────────────────────────────────────────────────
const formatIST = (date) =>
    new Date(date).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });

const baseStyles = `
  font-family: 'Segoe UI', Arial, sans-serif;
  margin: 0; padding: 0; background: #f0f4f8;
`;

// ── Template: Meeting Invitation ──────────────────────────────────────────────
const buildInvitationEmail = (meeting) => {
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const joinLink = `${frontendUrl}/join/${meeting.roomId}`;
    const formattedTime = formatIST(meeting.scheduledAt);

    return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="${baseStyles}">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f4f8;padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#2563eb,#7c3aed);padding:40px 40px 32px;text-align:center;">
            <div style="display:inline-block;background:rgba(255,255,255,0.15);border-radius:12px;padding:10px 20px;margin-bottom:16px;">
              <span style="color:#ffffff;font-size:22px;font-weight:800;letter-spacing:-0.5px;">Meet<span style="color:#a5f3fc;">AI</span></span>
            </div>
            <h1 style="color:#ffffff;margin:0;font-size:26px;font-weight:700;letter-spacing:-0.3px;">
              📅 You're Invited to a Meeting
            </h1>
            <p style="color:rgba(255,255,255,0.8);margin:10px 0 0;font-size:15px;">
              A new meeting has been scheduled for you
            </p>
          </td>
        </tr>

        <!-- Greeting -->
        <tr>
          <td style="padding:36px 40px 0;">
            <p style="margin:0;font-size:16px;color:#374151;line-height:1.6;">
              Dear Participant,
            </p>
            <p style="margin:12px 0 0;font-size:15px;color:#6b7280;line-height:1.7;">
              We are pleased to inform you that a meeting has been scheduled on the <strong>MeetAI</strong> platform.
              Please find the details below and make sure to join on time.
            </p>
          </td>
        </tr>

        <!-- Meeting Details Card -->
        <tr>
          <td style="padding:28px 40px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8faff;border:1px solid #e0e7ff;border-radius:12px;overflow:hidden;">
              <tr>
                <td style="padding:24px 28px;">

                  <table width="100%" cellpadding="0" cellspacing="8">
                    <tr>
                      <td width="28" valign="top" style="padding-top:2px;">
                        <span style="font-size:18px;">📌</span>
                      </td>
                      <td>
                        <p style="margin:0;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:0.8px;font-weight:600;">Meeting Title</p>
                        <p style="margin:4px 0 0;font-size:18px;font-weight:700;color:#1e1b4b;">${meeting.title}</p>
                      </td>
                    </tr>
                  </table>

                  <hr style="border:none;border-top:1px solid #e0e7ff;margin:18px 0;">

                  <table width="100%" cellpadding="0" cellspacing="8">
                    <tr>
                      <td width="28" valign="top" style="padding-top:2px;">
                        <span style="font-size:18px;">🕐</span>
                      </td>
                      <td>
                        <p style="margin:0;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:0.8px;font-weight:600;">Date &amp; Time (IST)</p>
                        <p style="margin:4px 0 0;font-size:15px;font-weight:600;color:#1e1b4b;">${formattedTime}</p>
                      </td>
                    </tr>
                  </table>

                  <hr style="border:none;border-top:1px solid #e0e7ff;margin:18px 0;">

                  <table width="100%" cellpadding="0" cellspacing="8">
                    <tr>
                      <td width="28" valign="top" style="padding-top:2px;">
                        <span style="font-size:18px;">👤</span>
                      </td>
                      <td>
                        <p style="margin:0;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:0.8px;font-weight:600;">Organized by</p>
                        <p style="margin:4px 0 0;font-size:15px;font-weight:600;color:#1e1b4b;">MeetAI Team</p>
                      </td>
                    </tr>
                  </table>

                  <hr style="border:none;border-top:1px solid #e0e7ff;margin:18px 0;">

                  <table width="100%" cellpadding="0" cellspacing="8">
                    <tr>
                      <td width="28" valign="top" style="padding-top:2px;">
                        <span style="font-size:18px;">🔗</span>
                      </td>
                      <td>
                        <p style="margin:0;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:0.8px;font-weight:600;">Room Link</p>
                        <p style="margin:4px 0 0;font-size:13px;color:#2563eb;word-break:break-all;">${joinLink}</p>
                      </td>
                    </tr>
                  </table>

                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- CTA Button -->
        <tr>
          <td style="padding:0 40px 32px;text-align:center;">
            <a href="${joinLink}"
               style="display:inline-block;background:linear-gradient(135deg,#2563eb,#7c3aed);color:#ffffff;text-decoration:none;padding:16px 40px;border-radius:10px;font-size:16px;font-weight:700;letter-spacing:0.3px;box-shadow:0 4px 14px rgba(37,99,235,0.35);">
              Join Meeting →
            </a>
          </td>
        </tr>

        <!-- Note -->
        <tr>
          <td style="padding:0 40px 32px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#fefce8;border-left:4px solid #f59e0b;border-radius:0 8px 8px 0;padding:16px 20px;">
              <tr>
                <td style="padding:16px 20px;">
                  <p style="margin:0;font-size:14px;color:#78350f;line-height:1.6;">
                    <strong>⚠️ Please note:</strong> Kindly join the meeting a few minutes before the scheduled time to avoid any technical delays.
                    You will receive a reminder email <strong>10 minutes before</strong> the meeting starts.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f8faff;padding:24px 40px;border-top:1px solid #e0e7ff;text-align:center;">
            <p style="margin:0;font-size:14px;color:#374151;">
              Warm regards,<br>
              <strong style="color:#2563eb;">The MeetAI Team</strong>
            </p>
            <p style="margin:12px 0 0;font-size:12px;color:#9ca3af;">
              This is an automated message from MeetAI · AI-Powered Meeting Platform.<br>
              Please do not reply to this email.
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
};

// ── Template: 10-Minute Reminder ──────────────────────────────────────────────
const buildReminderEmail = (meeting) => {
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const joinLink = `${frontendUrl}/join/${meeting.roomId}`;
    const formattedTime = formatIST(meeting.scheduledAt);

    return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="${baseStyles}">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f4f8;padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#dc2626,#ea580c);padding:40px 40px 32px;text-align:center;">
            <div style="display:inline-block;background:rgba(255,255,255,0.15);border-radius:12px;padding:10px 20px;margin-bottom:16px;">
              <span style="color:#ffffff;font-size:22px;font-weight:800;letter-spacing:-0.5px;">Meet<span style="color:#fde68a;">AI</span></span>
            </div>
            <h1 style="color:#ffffff;margin:0;font-size:26px;font-weight:700;letter-spacing:-0.3px;">
              ⏰ Meeting Starts in 10 Minutes!
            </h1>
            <p style="color:rgba(255,255,255,0.85);margin:10px 0 0;font-size:15px;">
              Your meeting is about to begin — please join now
            </p>
          </td>
        </tr>

        <!-- Greeting -->
        <tr>
          <td style="padding:36px 40px 0;">
            <p style="margin:0;font-size:16px;color:#374151;line-height:1.6;">
              Dear Participant,
            </p>
            <p style="margin:12px 0 0;font-size:15px;color:#6b7280;line-height:1.7;">
              This is a friendly reminder that your meeting on <strong>MeetAI</strong> is starting in <strong>10 minutes</strong>.
              Please join the room promptly to avoid delays.
            </p>
          </td>
        </tr>

        <!-- Meeting Details Card -->
        <tr>
          <td style="padding:28px 40px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;">
              <tr>
                <td style="padding:24px 28px;">

                  <table width="100%" cellpadding="0" cellspacing="8">
                    <tr>
                      <td width="28"><span style="font-size:18px;">📌</span></td>
                      <td>
                        <p style="margin:0;font-size:12px;color:#9a3412;text-transform:uppercase;letter-spacing:0.8px;font-weight:600;">Meeting</p>
                        <p style="margin:4px 0 0;font-size:18px;font-weight:700;color:#1e1b4b;">${meeting.title}</p>
                      </td>
                    </tr>
                  </table>

                  <hr style="border:none;border-top:1px solid #fed7aa;margin:18px 0;">

                  <table width="100%" cellpadding="0" cellspacing="8">
                    <tr>
                      <td width="28"><span style="font-size:18px;">🕐</span></td>
                      <td>
                        <p style="margin:0;font-size:12px;color:#9a3412;text-transform:uppercase;letter-spacing:0.8px;font-weight:600;">Scheduled At (IST)</p>
                        <p style="margin:4px 0 0;font-size:15px;font-weight:600;color:#1e1b4b;">${formattedTime}</p>
                      </td>
                    </tr>
                  </table>

                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- CTA Button -->
        <tr>
          <td style="padding:0 40px 32px;text-align:center;">
            <a href="${joinLink}"
               style="display:inline-block;background:linear-gradient(135deg,#dc2626,#ea580c);color:#ffffff;text-decoration:none;padding:16px 40px;border-radius:10px;font-size:16px;font-weight:700;letter-spacing:0.3px;box-shadow:0 4px 14px rgba(220,38,38,0.35);">
              Join Meeting Now →
            </a>
            <p style="margin:14px 0 0;font-size:12px;color:#9ca3af;">
              Or copy: <span style="color:#2563eb;">${joinLink}</span>
            </p>
          </td>
        </tr>

        <!-- Note -->
        <tr>
          <td style="padding:0 40px 32px;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="background:#f0fdf4;border-left:4px solid #22c55e;border-radius:0 8px 8px 0;padding:16px 20px;">
                  <p style="margin:0;font-size:14px;color:#14532d;line-height:1.6;">
                    ✅ Please join a minute or two early to ensure your audio and video are working properly.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f8faff;padding:24px 40px;border-top:1px solid #e0e7ff;text-align:center;">
            <p style="margin:0;font-size:14px;color:#374151;">
              Warm regards,<br>
              <strong style="color:#dc2626;">The MeetAI Team</strong>
            </p>
            <p style="margin:12px 0 0;font-size:12px;color:#9ca3af;">
              This is an automated reminder from MeetAI · AI-Powered Meeting Platform.<br>
              Please do not reply to this email.
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
};

// ── Send helpers ──────────────────────────────────────────────────────────────
const sendInvitationEmail = async (meeting) => {
    if (!meeting.invitedEmails || meeting.invitedEmails.length === 0) return;
    const transporter = createTransporter();
    if (!transporter) return;

    await transporter.sendMail({
        from: `"MeetAI" <${process.env.EMAIL_USER}>`,
        to: meeting.invitedEmails.join(", "),
        subject: `📅 Meeting Invitation: "${meeting.title}" — MeetAI`,
        html: buildInvitationEmail(meeting),
    });
    console.log(`[Email] Invitation sent for "${meeting.title}" → ${meeting.invitedEmails.join(", ")}`);
};

const sendReminderEmail = async (meeting) => {
    if (!meeting.invitedEmails || meeting.invitedEmails.length === 0) return;
    const transporter = createTransporter();
    if (!transporter) return;

    await transporter.sendMail({
        from: `"MeetAI" <${process.env.EMAIL_USER}>`,
        to: meeting.invitedEmails.join(", "),
        subject: `⏰ Reminder: "${meeting.title}" starts in 10 minutes — MeetAI`,
        html: buildReminderEmail(meeting),
    });
    console.log(`[Email] Reminder sent for "${meeting.title}" → ${meeting.invitedEmails.join(", ")}`);
};

module.exports = { sendInvitationEmail, sendReminderEmail };
