import { useState } from "react";
import api from "../api/axios";

const Icon = ({ path, size = 16 }) => (
  <svg width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d={path} />
  </svg>
);

const PATHS = {
  x:        "M6 18L18 6M6 6l12 12",
  calendar: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  users:    "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
  check:    "M5 13l4 4L19 7",
  copy:     "M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3",
};

const minDatetime = () => {
  const d = new Date(Date.now() + 5 * 60_000);
  return d.toISOString().slice(0, 16);
};

const ScheduleMeetingModal = ({ onClose, onSuccess }) => {
  const [title, setTitle]           = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [emails, setEmails]         = useState([]);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState("");
  const [created, setCreated]       = useState(null);
  const [copied, setCopied]         = useState(false);

  const handleEmailKey = (e) => {
    if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addEmail(); }
  };

  const addEmail = () => {
    const val = emailInput.trim().replace(/,/g, "");
    if (!val) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) { setError("Please enter a valid email address"); return; }
    if (!emails.includes(val)) setEmails(prev => [...prev, val]);
    setEmailInput(""); setError("");
  };

  const removeEmail = (email) => setEmails(prev => prev.filter(e => e !== email));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!title.trim()) return setError("Meeting title is required");
    if (!scheduledAt) return setError("Please pick a date and time");

    const finalEmails = [...emails];
    if (emailInput.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.trim()))
      finalEmails.push(emailInput.trim());

    setLoading(true);
    try {
      const { data } = await api.post("/schedule", {
        title: title.trim(),
        scheduledAt: new Date(scheduledAt).toISOString(),
        invitedEmails: finalEmails,
      });
      setCreated(data);
      onSuccess(data);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to schedule meeting");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = () => {
    if (!created) return;
    const link = `${window.location.origin}/join/${created.roomId}`;
    navigator.clipboard.writeText(link).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  };

  // Success screen
  if (created) {
    const joinLink = `${window.location.origin}/join/${created.roomId}`;
    const fmtDate = new Date(created.scheduledAt).toLocaleString("en-US", {
      weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
    });
    return (
      <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
        <div className="modal-box" role="dialog" aria-modal="true" style={{ textAlign: "center", padding: "36px 30px" }}>
          <div style={{ width: 60, height: 60, borderRadius: "50%", background: "#ECFDF5", border: "1px solid #A7F3D0", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 18px" }}>
            <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="#059669" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: "1.2rem", color: "var(--text-primary)", marginBottom: 6 }}>
            Meeting Scheduled!
          </h2>
          <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", marginBottom: 24 }}>
            {created.invitedEmails?.length > 0
              ? `Invitation sent to ${created.invitedEmails.length} participant${created.invitedEmails.length > 1 ? "s" : ""}`
              : "Your meeting has been created"}
          </p>

          <div style={{ background: "#F9FAFB", border: "1px solid var(--border)", borderRadius: 10, padding: "14px 16px", marginBottom: 16, textAlign: "left" }}>
            <p style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: 4 }}>{created.title}</p>
            <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>{fmtDate}</p>
          </div>

          <div style={{ background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 10, padding: "12px 14px", marginBottom: 24 }}>
            <p style={{ fontSize: "0.7rem", fontWeight: 600, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8 }}>
              Meeting join link
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ flex: 1, fontSize: "0.74rem", color: "#1D4ED8", fontFamily: "monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {joinLink}
              </span>
              <button type="button" onClick={handleCopyLink}
                style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 5, padding: "5px 12px", borderRadius: 7,
                  border: "1px solid #BFDBFE", background: "white",
                  color: copied ? "#059669" : "#2D8CFF", cursor: "pointer", fontSize: "0.76rem", fontWeight: 600, transition: "all 0.15s" }}
              >
                <Icon path={copied ? PATHS.check : PATHS.copy} size={12} />
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>

          <button className="btn-primary" onClick={onClose} style={{ width: "100%", padding: "11px" }}>Done</button>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-box" role="dialog" aria-modal="true" aria-label="Schedule Meeting">
        {/* Header */}
        <div className="modal-header">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="#2D8CFF" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: "1.1rem", color: "var(--text-primary)" }}>
                Schedule Meeting
              </h2>
            </div>
            <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", paddingLeft: 48 }}>
              Invitees will receive a reminder 10 min before start
            </p>
          </div>
          <button onClick={onClose}
            style={{ background: "var(--bg-page)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text-secondary)", cursor: "pointer", padding: 7, display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s", flexShrink: 0 }}
            onMouseEnter={e => e.currentTarget.style.background = "#F3F4F6"}
            onMouseLeave={e => e.currentTarget.style.background = "var(--bg-page)"}
          >
            <Icon path={PATHS.x} size={14} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div>
              <label className="form-label" htmlFor="sched-title">Meeting Title</label>
              <input id="sched-title" className="input-dark" type="text" placeholder="e.g. Q2 Sprint Planning"
                value={title} onChange={e => setTitle(e.target.value)} autoFocus />
            </div>

            <div>
              <label className="form-label" htmlFor="sched-datetime">Date & Time</label>
              <input id="sched-datetime" className="input-dark" type="datetime-local"
                min={minDatetime()} value={scheduledAt} onChange={e => setScheduledAt(e.target.value)} />
            </div>

            <div>
              <label className="form-label">Invite Participants</label>
              <div className="chip-input-area">
                {emails.map(email => (
                  <span key={email} className="email-chip">
                    {email}
                    <button type="button" onClick={() => removeEmail(email)} title="Remove">×</button>
                  </span>
                ))}
                <input className="chip-input" type="email"
                  placeholder={emails.length === 0 ? "Add emails — press Enter to confirm" : "Add another email…"}
                  value={emailInput} onChange={e => setEmailInput(e.target.value)}
                  onKeyDown={handleEmailKey} onBlur={addEmail}
                />
              </div>
              <p style={{ fontSize: "0.74rem", color: "var(--text-muted)", marginTop: 5 }}>
                Press Enter or comma after each email address
              </p>
            </div>

            {error && (
              <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, padding: "10px 14px", fontSize: "0.84rem", color: "#B91C1C" }}>
                {error}
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-ghost" onClick={onClose} disabled={loading}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={loading} style={{ padding: "10px 24px", minWidth: 150 }}>
              {loading ? (
                <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                    style={{ animation: "spin-smooth 0.8s linear infinite" }}>
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                  </svg>
                  Scheduling…
                </span>
              ) : (
                <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <Icon path={PATHS.check} size={14} /> Schedule Meeting
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ScheduleMeetingModal;
