import { useState } from "react";
import api from "../api/axios";
import LiveRecorder from "../components/LiveRecorder";

/* ── Icon helper ── */
const Icon = ({ path, size = 18 }) => (
    <svg width={size} height={size} fill="none" viewBox="0 0 24 24"
        stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
);

const ICONS = {
    mic: "M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3zM19 10a7 7 0 01-14 0M12 19v4m-4 0h8",
    spark: "M13 10V3L4 14h7v7l9-11h-7z",
    spin: "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15",
    summary: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
    tick: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
    task: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
    risk: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
    insight: "M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z",
    user: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
    calendar: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
};

/* ── Sentiment badge ── */
const SentimentBadge = ({ sentiment }) => {
    const map = {
        Positive: { bg: "rgba(34,211,165,0.15)", color: "#22d3a5", border: "rgba(34,211,165,0.3)", emoji: "😊" },
        Negative: { bg: "rgba(239,68,68,0.15)", color: "#ef4444", border: "rgba(239,68,68,0.3)", emoji: "😟" },
        Neutral: { bg: "rgba(79,142,247,0.15)", color: "#4f8ef7", border: "rgba(79,142,247,0.3)", emoji: "😐" },
    };
    const s = map[sentiment] ?? map.Neutral;
    return (
        <span style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}`, padding: "4px 14px", borderRadius: 20, fontSize: "0.78rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 6 }}>
            {s.emoji} {sentiment ?? "Neutral"}
        </span>
    );
};

/* ── Result card ── */
const Card = ({ iconPath, iconClass, title, children }) => (
    <div className="glass-card animate-fade-in-up" style={{ padding: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <div className={iconClass} style={{ width: 30, height: 30, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon path={iconPath} size={14} />
            </div>
            <h3 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: "0.92rem", color: "var(--text-primary)" }}>{title}</h3>
        </div>
        {children}
    </div>
);

/* ═══════════════════════════════════════════════ */
const LiveRecord = () => {
    const [title, setTitle] = useState("");
    const [transcript, setTranscript] = useState("");
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [submitError, setSubmitError] = useState("");

    const handleTranscript = (text) => {
        setTranscript(text);
        setResult(null);
        setSubmitError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!title.trim() || !transcript.trim()) return;
        setLoading(true);
        setResult(null);
        setSubmitError("");
        try {
            const res = await api.post("/meetings", { title, transcript });
            setResult(res.data);
            setTitle("");
            setTranscript("");
        } catch (err) {
            console.error(err);
            setSubmitError("Failed to save meeting. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const ai = result?.meeting ?? result ?? {};

    return (
        <div>
            {/* ── Page header ── */}
            <div className="animate-fade-in-up" style={{ marginBottom: 32 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 4 }}>
                    <div style={{ width: 42, height: 42, borderRadius: 12, background: "linear-gradient(135deg,#ef4444,#f97316)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Icon path={ICONS.mic} size={22} />
                    </div>
                    <div>
                        <h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.03em" }}>
                            Live Meeting Recorder
                        </h1>
                        <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: 2 }}>
                            Record your meeting → auto-transcribe → AI summary → saved to MongoDB
                        </p>
                    </div>
                </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: result ? "1fr 1.1fr" : "1fr", gap: 28 }}>

                {/* ── Left: Form ── */}
                <div className="glass-card animate-fade-in-up delay-100" style={{ padding: 32, alignSelf: "start" }}>
                    <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "1rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: 22 }}>
                        Recording Studio
                    </h2>

                    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                        {/* Meeting title */}
                        <div>
                            <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 8 }}>
                                Meeting Title
                            </label>
                            <input className="input-dark" type="text" placeholder="e.g. Q4 Planning Session"
                                value={title} onChange={e => setTitle(e.target.value)} required />
                        </div>

                        {/* Live Recorder widget */}
                        <div>
                            <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 8 }}>
                                🎤 Audio Input
                            </label>
                            <LiveRecorder onTranscript={handleTranscript} />
                        </div>

                        {/* Divider */}
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                            <div style={{ flex: 1, height: 1, background: "var(--border-subtle)" }} />
                            <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", fontWeight: 600 }}>OR EDIT TRANSCRIPT</span>
                            <div style={{ flex: 1, height: 1, background: "var(--border-subtle)" }} />
                        </div>

                        {/* Transcript textarea */}
                        <div>
                            <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 8 }}>
                                Transcript
                            </label>
                            <textarea className="input-dark"
                                placeholder="Transcript will auto-fill after recording, or paste manually…"
                                value={transcript}
                                onChange={e => setTranscript(e.target.value)}
                                rows={8}
                                style={{ resize: "vertical", lineHeight: 1.7 }} />
                        </div>

                        {submitError && (
                            <p style={{ color: "#ef4444", fontSize: "0.82rem", marginTop: -8 }}>{submitError}</p>
                        )}

                        {/* Submit */}
                        <button type="submit" className="btn-primary"
                            disabled={loading || !transcript.trim() || !title.trim()}
                            style={{ marginTop: 4 }}>
                            <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                                {loading ? (
                                    <>
                                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2}
                                            style={{ animation: "spin-slow 1s linear infinite" }}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d={ICONS.spin} />
                                        </svg>
                                        Analysing with AI…
                                    </>
                                ) : (
                                    <><Icon path={ICONS.spark} size={16} /> Generate AI Report</>
                                )}
                            </span>
                        </button>
                    </form>
                </div>

                {/* ── Right: Results ── */}
                {result && (
                    <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: 18 }}>

                        {/* Sentiment banner */}
                        {ai.sentiment && (
                            <div style={{ background: "linear-gradient(135deg,rgba(79,142,247,0.08),rgba(155,89,245,0.08))", border: "1px solid rgba(79,142,247,0.18)", borderRadius: 14, padding: "14px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-secondary)" }}>Meeting Sentiment</span>
                                <SentimentBadge sentiment={ai.sentiment} />
                            </div>
                        )}

                        {/* Summary */}
                        {ai.summary && (
                            <Card iconPath={ICONS.summary} iconClass="icon-bg-blue" title="AI Summary">
                                <p style={{ color: "var(--text-secondary)", lineHeight: 1.8, fontSize: "0.88rem" }}>{ai.summary}</p>
                            </Card>
                        )}

                        {/* Decisions */}
                        {ai.decisions?.length > 0 && (
                            <Card iconPath={ICONS.tick} iconClass="icon-bg-green" title="Key Decisions">
                                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                    {ai.decisions.map((d, i) => (
                                        <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                                            <div style={{ width: 20, height: 20, borderRadius: "50%", background: "rgba(34,211,165,0.15)", color: "#22d3a5", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.68rem", fontWeight: 700, flexShrink: 0, marginTop: 2 }}>{i + 1}</div>
                                            <p style={{ color: "var(--text-secondary)", fontSize: "0.86rem", lineHeight: 1.65 }}>{d}</p>
                                        </div>
                                    ))}
                                </div>
                            </Card>
                        )}

                        {/* Action Items */}
                        {(ai.actionItems ?? result.tasks)?.length > 0 && (
                            <Card iconPath={ICONS.task} iconClass="icon-bg-purple" title="Action Items">
                                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                    {(ai.actionItems ?? result.tasks).map((item, i) => (
                                        <div key={item._id ?? i} style={{ background: "rgba(255,255,255,0.025)", border: "1px solid var(--border-subtle)", borderRadius: 10, padding: "12px 14px" }}>
                                            <p style={{ color: "var(--text-primary)", fontWeight: 500, fontSize: "0.86rem", marginBottom: 6 }}>{item.task}</p>
                                            <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                                                {item.assignedTo && item.assignedTo !== "Unknown" && (
                                                    <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                                                        <Icon path={ICONS.user} size={11} /> {item.assignedTo}
                                                    </span>
                                                )}
                                                {item.deadline && (
                                                    <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                                                        <Icon path={ICONS.calendar} size={11} /> {item.deadline}
                                                    </span>
                                                )}
                                                <span className="badge-pending" style={{ marginLeft: "auto" }}>Pending</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </Card>
                        )}

                        {/* Risks */}
                        {ai.risks?.length > 0 && (
                            <Card iconPath={ICONS.risk} iconClass="icon-bg-orange" title={`Risks · ${ai.risks.length} identified`}>
                                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                    {ai.risks.map((r, i) => (
                                        <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                                            <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#f97316", flexShrink: 0, marginTop: 7 }} />
                                            <p style={{ color: "var(--text-secondary)", fontSize: "0.86rem", lineHeight: 1.65 }}>{r}</p>
                                        </div>
                                    ))}
                                </div>
                            </Card>
                        )}

                        {/* Insights */}
                        {ai.insights?.length > 0 && (
                            <Card iconPath={ICONS.insight} iconClass="icon-bg-purple" title="AI Insights">
                                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                    {ai.insights.map((ins, i) => (
                                        <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                                            <div style={{ width: 20, height: 20, borderRadius: "50%", background: "rgba(155,89,245,0.15)", color: "#9b59f5", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.68rem", fontWeight: 700, flexShrink: 0, marginTop: 2 }}>★</div>
                                            <p style={{ color: "var(--text-secondary)", fontSize: "0.86rem", lineHeight: 1.65 }}>{ins}</p>
                                        </div>
                                    ))}
                                </div>
                            </Card>
                        )}

                    </div>
                )}
            </div>
        </div>
    );
};

export default LiveRecord;
