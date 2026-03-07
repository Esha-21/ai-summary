// components/ScheduleMeetingModal.jsx
// Full-featured modal for scheduling a new meeting with email invites

import { useState } from "react";
import api from "../api/axios";

const Icon = ({ path, size = 16 }) => (
    <svg width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
);

const PATHS = {
    x: "M6 18L18 6M6 6l12 12",
    calendar: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
    users: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
    check: "M5 13l4 4L19 7",
};

// Minimum datetime string for input (now + 5 min)
const minDatetime = () => {
    const d = new Date(Date.now() + 5 * 60_000);
    // Trim seconds/ms so the datetime-local input min works cross-browser
    return d.toISOString().slice(0, 16);
};

const ScheduleMeetingModal = ({ onClose, onSuccess }) => {
    const [title, setTitle] = useState("");
    const [scheduledAt, setScheduledAt] = useState("");
    const [emailInput, setEmailInput] = useState("");
    const [emails, setEmails] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Add email chip on Enter or comma
    const handleEmailKey = (e) => {
        if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            addEmail();
        }
    };

    const addEmail = () => {
        const val = emailInput.trim().replace(/,/g, "");
        if (!val) return;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
            setError("Please enter a valid email address");
            return;
        }
        if (emails.includes(val)) {
            setEmailInput("");
            return;
        }
        setEmails((prev) => [...prev, val]);
        setEmailInput("");
        setError("");
    };

    const removeEmail = (email) => setEmails((prev) => prev.filter((e) => e !== email));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!title.trim()) return setError("Meeting title is required");
        if (!scheduledAt) return setError("Please pick a date and time");

        // Flush any unsubmitted email in the input box
        const finalEmails = [...emails];
        if (emailInput.trim()) {
            const val = emailInput.trim();
            if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) finalEmails.push(val);
        }

        setLoading(true);
        try {
            const { data } = await api.post("/schedule", {
                title: title.trim(),
                scheduledAt,
                invitedEmails: finalEmails,
            });
            onSuccess(data);
        } catch (err) {
            setError(err?.response?.data?.message || "Failed to schedule meeting");
        } finally {
            setLoading(false);
        }
    };

    // Close on backdrop click
    const handleBackdrop = (e) => {
        if (e.target === e.currentTarget) onClose();
    };

    return (
        <div className="modal-overlay" onClick={handleBackdrop}>
            <div className="modal-box" role="dialog" aria-modal="true" aria-label="Schedule Meeting">
                {/* Header */}
                <div className="modal-header">
                    <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                            <div
                                style={{
                                    width: 36,
                                    height: 36,
                                    borderRadius: 10,
                                    background: "linear-gradient(135deg,#3b82f6,#8b5cf6)",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                }}
                            >
                                <Icon path={PATHS.calendar} size={17} />
                            </div>
                            <h2
                                style={{
                                    fontFamily: "'Space Grotesk',sans-serif",
                                    fontWeight: 700,
                                    fontSize: "1.15rem",
                                    color: "var(--text-primary)",
                                }}
                            >
                                Schedule Meeting
                            </h2>
                        </div>
                        <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", paddingLeft: 46 }}>
                            Invites will receive an email reminder 10 min before start
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        style={{
                            background: "rgba(255,255,255,0.06)",
                            border: "1px solid rgba(255,255,255,0.1)",
                            borderRadius: 8,
                            color: "var(--text-secondary)",
                            cursor: "pointer",
                            padding: 6,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            transition: "all 0.15s",
                            flexShrink: 0,
                        }}
                    >
                        <Icon path={PATHS.x} size={15} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit}>
                    <div className="modal-body">
                        {/* Meeting Title */}
                        <div>
                            <label className="form-label" htmlFor="sched-title">Meeting Title</label>
                            <input
                                id="sched-title"
                                className="input-dark"
                                type="text"
                                placeholder="e.g. Q2 Sprint Planning"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                autoFocus
                            />
                        </div>

                        {/* Date & Time — single datetime-local row */}
                        <div>
                            <label className="form-label" htmlFor="sched-datetime">Date & Time</label>
                            <input
                                id="sched-datetime"
                                className="input-dark"
                                type="datetime-local"
                                min={minDatetime()}
                                value={scheduledAt}
                                onChange={(e) => setScheduledAt(e.target.value)}
                                style={{ colorScheme: "dark" }}
                            />
                        </div>

                        {/* Invite Participants */}
                        <div>
                            <label className="form-label">
                                <Icon path={PATHS.users} size={12} style={{ marginRight: 4 }} />
                                Invite Participants
                            </label>
                            <div className="chip-input-area">
                                {emails.map((email) => (
                                    <span key={email} className="email-chip">
                                        {email}
                                        <button type="button" onClick={() => removeEmail(email)} title="Remove">×</button>
                                    </span>
                                ))}
                                <input
                                    className="chip-input"
                                    type="email"
                                    placeholder={emails.length === 0 ? "Add emails — press Enter to confirm" : "Add another email…"}
                                    value={emailInput}
                                    onChange={(e) => setEmailInput(e.target.value)}
                                    onKeyDown={handleEmailKey}
                                    onBlur={addEmail}
                                />
                            </div>
                            <p style={{ fontSize: "0.72rem", color: "var(--text-secondary)", marginTop: 5 }}>
                                Press Enter or comma after each email address
                            </p>
                        </div>

                        {/* Error */}
                        {error && (
                            <div
                                style={{
                                    background: "rgba(239,68,68,0.1)",
                                    border: "1px solid rgba(239,68,68,0.3)",
                                    borderRadius: 10,
                                    padding: "10px 14px",
                                    fontSize: "0.83rem",
                                    color: "#ef4444",
                                }}
                            >
                                {error}
                            </div>
                        )}
                    </div>

                    <div className="modal-footer">
                        <button type="button" className="btn-ghost" onClick={onClose} disabled={loading}>
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn-primary"
                            disabled={loading}
                            style={{ padding: "10px 22px", fontSize: "0.88rem", minWidth: 150 }}
                        >
                            <span style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "center", gap: 7 }}>
                                {loading ? (
                                    <>
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation: "spin-slow 0.8s linear infinite" }}>
                                            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                                        </svg>
                                        Scheduling…
                                    </>
                                ) : (
                                    <>
                                        <Icon path={PATHS.check} size={14} />
                                        Schedule Meeting
                                    </>
                                )}
                            </span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ScheduleMeetingModal;
