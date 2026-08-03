// ─────────────────────────────────────────────────────────────────────────────
// services/emailService.js
// Robust Triple-Provider Email Service (Gmail SMTP + SendGrid HTTPS + Resend HTTPS)
// Designed for seamless local development and production failover on Render.
// ─────────────────────────────────────────────────────────────────────────────

const nodemailer = require("nodemailer");
const sgMail = require("@sendgrid/mail");

// ── Service Configuration & Verification ──────────────────────────────────────
const CONFIG = {
    provider: process.env.EMAIL_PROVIDER || "gmail", // "gmail", "sendgrid", or "resend"
    gmail: {
        host: process.env.EMAIL_SMTP_HOST || "smtp.gmail.com",
        port: parseInt(process.env.EMAIL_SMTP_PORT || "465", 10),
        secure: process.env.EMAIL_SECURE !== "false", // default to true (SSL on 465)
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
    sendgrid: {
        apiKey: process.env.SENDGRID_API_KEY,
        fromEmail: process.env.SENDGRID_FROM_EMAIL || process.env.EMAIL_USER,
    },
    resend: {
        apiKey: process.env.RESEND_API_KEY,
        fromEmail: process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev",
    }
};

let nodemailerTransporter = null;
let isSendGridInitialized = false;

// Initialize Nodemailer SMTP Transporter
const initNodemailer = () => {
    if (!CONFIG.gmail.user || !CONFIG.gmail.pass) {
        console.warn("[Email][Gmail] Warning: EMAIL_USER or EMAIL_PASS not set. Gmail SMTP is disabled.");
        return null;
    }

    try {
        const transporterOpts = {
            host: CONFIG.gmail.host,
            port: CONFIG.gmail.port,
            secure: CONFIG.gmail.secure,
            family: 4, // Force IPv4 — Render Free Tier prevents IPv6 SMTP calls
            auth: {
                user: CONFIG.gmail.user,
                pass: CONFIG.gmail.pass,
            },
            connectionTimeout: 5000, 
            greetingTimeout: 5000,
            socketTimeout: 8000,
        };

        nodemailerTransporter = nodemailer.createTransport(transporterOpts);

        // Verify configuration asynchronously on startup (non-blocking)
        nodemailerTransporter.verify((error) => {
            if (error) {
                const isRenderBlocked = error.code === "ENETUNREACH" || error.code === "ETIMEDOUT" || error.code === "ECONNREFUSED";
                if (isRenderBlocked) {
                    console.warn("[Email][Gmail] Startup SMTP check failed — outbound SMTP is BLOCKED (expected on Render Free Tier).");
                    console.warn("[Email][Gmail] ✅ This is NOT a problem. SendGrid/Resend will handle all email delivery via HTTPS.");
                } else {
                    console.error("[Email][Gmail] Transporter verification failed on startup!");
                    console.error(`[Email][Gmail] Error Details: ${error.message}`);
                    console.warn(
                        "[Email][Gmail] 👉 Action Required: Verify your EMAIL_USER and EMAIL_PASS. " +
                        "Ensure you are using a Google App Password (not your main account password) and 2-Step Verification is enabled. " +
                        "Note: Render Free Tier blocks outbound SMTP ports (25, 465, 587). This error is expected on Render Free Tier."
                    );
                }
            } else {
                console.log(`[Email][Gmail] Transporter successfully verified and ready for ${CONFIG.gmail.host}:${CONFIG.gmail.port}`);
            }
        });

        return nodemailerTransporter;
    } catch (err) {
        console.error("[Email][Gmail] Initialization error:", err.message);
        return null;
    }
};

// Initialize SendGrid HTTPS client
const initSendGrid = () => {
    if (!CONFIG.sendgrid.apiKey) {
        console.warn("[Email][SendGrid] Warning: SENDGRID_API_KEY not set. SendGrid provider is disabled.");
        return false;
    }
    try {
        sgMail.setApiKey(CONFIG.sendgrid.apiKey);
        isSendGridInitialized = true;
        // Log a masked key preview so you can confirm Render injected the right value
        const key = CONFIG.sendgrid.apiKey;
        const preview = key.length > 10 ? `${key.slice(0, 6)}...${key.slice(-4)}` : "[too short]";
        console.log(`[Email][SendGrid] Client initialized. API key preview: ${preview} | From: ${CONFIG.sendgrid.fromEmail || "(not set)"}`);
        return true;
    } catch (err) {
        console.error("[Email][SendGrid] Initialization error:", err.message);
        return false;
    }
};

// Auto-run initializers on module load
initNodemailer();
initSendGrid();

// ── Shared Helpers ────────────────────────────────────────────────────────────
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

// ── Template Generators ───────────────────────────────────────────────────────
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
               You're Invited to a Meeting
             </h1>
          </td>
        </tr>
        <!-- Greeting -->
        <tr>
          <td style="padding:36px 40px 0;">
            <p style="margin:0;font-size:16px;color:#374151;line-height:1.6;">Dear Participant,</p>
            <p style="margin:12px 0 0;font-size:15px;color:#6b7280;line-height:1.7;">
              We are pleased to inform you that a meeting has been scheduled on the <strong>MeetAI</strong> platform.
            </p>
          </td>
        </tr>
        <!-- Details Card -->
        <tr>
          <td style="padding:28px 40px;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8faff;border:1px solid #e0e7ff;border-radius:12px;overflow:hidden;">
              <tr>
                <td style="padding:24px 28px;">
                  <table width="100%" cellpadding="0" cellspacing="8">
                    <tr>
                      <td width="28" valign="top" style="padding-top:2px;"><span style="font-size:18px;">📌</span></td>
                      <td>
                        <p style="margin:0;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:0.8px;font-weight:600;">Meeting Title</p>
                        <p style="margin:4px 0 0;font-size:18px;font-weight:700;color:#1e1b4b;">${meeting.title}</p>
                      </td>
                    </tr>
                  </table>
                  <hr style="border:none;border-top:1px solid #e0e7ff;margin:18px 0;">
                  <table width="100%" cellpadding="0" cellspacing="8">
                    <tr>
                      <td width="28" valign="top" style="padding-top:2px;"><span style="font-size:18px;">🕐</span></td>
                      <td>
                        <p style="margin:0;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:0.8px;font-weight:600;">Date &amp; Time (IST)</p>
                        <p style="margin:4px 0 0;font-size:15px;font-weight:600;color:#1e1b4b;">${formattedTime}</p>
                      </td>
                    </tr>
                  </table>
                  <hr style="border:none;border-top:1px solid #e0e7ff;margin:18px 0;">
                  <table width="100%" cellpadding="0" cellspacing="8">
                    <tr>
                      <td width="28" valign="top" style="padding-top:2px;"><span style="font-size:18px;">🔗</span></td>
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
        <!-- CTA -->
        <tr>
          <td style="padding:0 40px 32px;text-align:center;">
            <a href="${joinLink}"
               style="display:inline-block;background:linear-gradient(135deg,#2563eb,#7c3aed);color:#ffffff;text-decoration:none;padding:16px 40px;border-radius:10px;font-size:16px;font-weight:700;letter-spacing:0.3px;box-shadow:0 4px 14px rgba(37,99,235,0.35);">
              Join Meeting →
            </a>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
};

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
            <span style="color:#ffffff;font-size:22px;font-weight:800;">MeetAI</span>
            <h1 style="color:#ffffff;margin:10px 0 0;font-size:26px;font-weight:700;">
              ⏰ Meeting Starts in 10 Minutes!
            </h1>
          </td>
        </tr>
        <!-- Greeting -->
        <tr>
          <td style="padding:36px 40px 0;">
            <p style="margin:0;font-size:16px;color:#374151;">Dear Participant,</p>
            <p style="margin:12px 0 0;font-size:15px;color:#6b7280;">
              This is a friendly reminder that your meeting on <strong>MeetAI</strong> is starting in <strong>10 minutes</strong>.
            </p>
          </td>
        </tr>
        <!-- Details Card -->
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
                        <p style="margin:0;font-size:12px;color:#9a3412;text-transform:uppercase;letter-spacing:0.8px;font-weight:600;">Scheduled At</p>
                        <p style="margin:4px 0 0;font-size:15px;font-weight:600;color:#1e1b4b;">${formattedTime}</p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <!-- CTA -->
        <tr>
          <td style="padding:0 40px 32px;text-align:center;">
            <a href="${joinLink}"
               style="display:inline-block;background:linear-gradient(135deg,#dc2626,#ea580c);color:#ffffff;text-decoration:none;padding:16px 40px;border-radius:10px;font-size:16px;font-weight:700;box-shadow:0 4px 14px rgba(220,38,38,0.35);">
              Join Meeting Now →
            </a>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
};

// ── Core Engine: Send with Retry & Failover ───────────────────────────────────

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const sendWithGmail = async (mailOptions) => {
    if (!nodemailerTransporter) initNodemailer();
    if (!nodemailerTransporter) throw new Error("Gmail SMTP transporter is unconfigured.");

    const payload = {
        from: `"MeetAI" <${CONFIG.gmail.user}>`,
        to: Array.isArray(mailOptions.to) ? mailOptions.to.join(", ") : mailOptions.to,
        subject: mailOptions.subject,
        html: mailOptions.html,
    };

    console.log(`[Email][Gmail] Attempting SMTP mail to ${payload.to}...`);
    return await nodemailerTransporter.sendMail(payload);
};

const sendWithSendGrid = async (mailOptions) => {
    if (!isSendGridInitialized) initSendGrid();
    if (!isSendGridInitialized) throw new Error("SendGrid client is unconfigured.");

    const payload = {
        from: {
            name: "MeetAI",
            email: CONFIG.sendgrid.fromEmail || CONFIG.gmail.user || "no-reply@meetai.com",
        },
        to: mailOptions.to,
        subject: mailOptions.subject,
        html: mailOptions.html,
    };

    console.log(`[Email][SendGrid] Attempting HTTPS API mail to ${Array.isArray(payload.to) ? payload.to.join(", ") : payload.to}...`);
    try {
        return await sgMail.send(payload);
    } catch (err) {
        // Extract and log the full SendGrid error response for easier debugging
        const sgErrors = err.response && err.response.body && err.response.body.errors;
        if (sgErrors && sgErrors.length > 0) {
            sgErrors.forEach((e, i) => {
                console.error(`[Email][SendGrid] API Error [${i + 1}]: ${e.message} (field: ${e.field || "n/a"})`);
            });
        }
        const statusCode = err.response && err.response.statusCode;
        if (statusCode === 401) throw new Error("Unauthorized");
        if (statusCode === 402) throw new Error("Maximum credits exceeded — SendGrid daily limit reached. Switch provider or wait for reset.");
        if (statusCode === 403) throw new Error("Forbidden — SENDGRID_FROM_EMAIL is not a verified sender.");
        throw new Error(err.message);
    }
};

const sendWithResend = async (mailOptions) => {
    if (!CONFIG.resend.apiKey) throw new Error("Resend API key is unconfigured.");

    const payload = {
        from: `MeetAI <${CONFIG.resend.fromEmail}>`,
        to: mailOptions.to,
        subject: mailOptions.subject,
        html: mailOptions.html,
    };

    console.log(`[Email][Resend] Attempting HTTPS API mail to ${Array.isArray(payload.to) ? payload.to.join(", ") : payload.to}...`);

    // Using modern, native node fetch API (highly standard in Node 18+)
    const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${CONFIG.resend.apiKey}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const errDetails = await response.json().catch(() => ({}));
        throw new Error(errDetails.message || `Resend HTTP error ${response.status}`);
    }

    return await response.json();
};

/**
 * Dispatch engine with multi-provider fallbacks and retries
 */
const dispatchEmail = async (mailOptions, maxRetries = 3) => {
    const primaryProvider = CONFIG.provider.toLowerCase();
    
    // Ordered pipeline of providers to attempt. Primary is always tried first.
    const allProviders = [
        { name: "gmail", method: sendWithGmail, active: !!(CONFIG.gmail.user && CONFIG.gmail.pass) },
        { name: "sendgrid", method: sendWithSendGrid, active: !!CONFIG.sendgrid.apiKey },
        { name: "resend", method: sendWithResend, active: !!CONFIG.resend.apiKey }
    ];

    // Sort pipeline to put primary first, keeping others active as fallbacks
    const pipeline = [
        ...allProviders.filter(p => p.name === primaryProvider && p.active),
        ...allProviders.filter(p => p.name !== primaryProvider && p.active)
    ];

    if (pipeline.length === 0) {
        throw new Error("No active email providers are configured. Set EMAIL_USER/EMAIL_PASS, SENDGRID_API_KEY, or RESEND_API_KEY.");
    }

    let lastError = null;

    for (const provider of pipeline) {
        console.log(`[Email][Dispatch] Activating pipeline provider: [${provider.name.toUpperCase()}]`);

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                const result = await provider.method(mailOptions);
                console.log(`[Email][Dispatch] Success! Email sent successfully via [${provider.name.toUpperCase()}] on attempt ${attempt}.`);
                return result;
            } catch (err) {
                lastError = err;
                console.error(`[Email][Dispatch] Attempt ${attempt}/${maxRetries} failed using [${provider.name.toUpperCase()}]. Error: ${err.message}`);
                
                // Print troubleshooting tips for known problems
                if (err.code === "ECONNREFUSED" || err.code === "ETIMEDOUT" || err.code === "ENETUNREACH" || err.message.toLowerCase().includes("timeout")) {
                    console.warn(`[Email][Diagnostics] Connection timeout/refused. This strongly indicates outbound SMTP is BLOCKED on your server (highly common on Render Free Tier).`);
                    console.warn(`[Email][Diagnostics] ➡️  Fix: Set EMAIL_PROVIDER=sendgrid or EMAIL_PROVIDER=resend in your Render environment variables.`);
                } else if (err.message.includes("Unauthorized") || err.message.includes("403") || err.message.includes("auth") || err.code === "EAUTH") {
                    if (provider.name === "sendgrid") {
                        console.warn(`[Email][Diagnostics] Authentication failed. Ensure your SendGrid API key is correct and SENDGRID_FROM_EMAIL matches a verified sender in your SendGrid account.`);
                    } else {
                        console.warn(`[Email][Diagnostics] Authentication failed. Ensure your App Password or SendGrid API key is correct.`);
                    }
                }

                if (attempt < maxRetries) {
                    const backoffMs = attempt * 2000;
                    console.log(`[Email][Dispatch] Retrying in ${backoffMs}ms...`);
                    await delay(backoffMs);
                }
            }
        }

        console.warn(`[Email][Dispatch] Provider [${provider.name.toUpperCase()}] exhausted all ${maxRetries} attempts. Triggering failover...`);
    }

    throw new Error(`Email delivery completely failed. Last Error: ${lastError ? lastError.message : "No available provider"}`);
};

// ── Exported API Methods ──────────────────────────────────────────────────────

const sendInvitationEmail = async (meeting) => {
    if (!meeting.invitedEmails || meeting.invitedEmails.length === 0) return;
    const validEmails = meeting.invitedEmails.filter(e => typeof e === "string" && e.trim().length > 0);
    if (validEmails.length === 0) return;
    return await dispatchEmail({
        to: validEmails,
        subject: `📅 Meeting Invitation: "${meeting.title}" — MeetAI`,
        html: buildInvitationEmail(meeting),
    });
};

const sendReminderEmail = async (meeting) => {
    if (!meeting.invitedEmails || meeting.invitedEmails.length === 0) return;
    const validEmails = meeting.invitedEmails.filter(e => typeof e === "string" && e.trim().length > 0);
    if (validEmails.length === 0) return;
    return await dispatchEmail({
        to: validEmails,
        subject: `⏰ Reminder: "${meeting.title}" starts in 10 minutes — MeetAI`,
        html: buildReminderEmail(meeting),
    });
};

module.exports = { sendInvitationEmail, sendReminderEmail };
