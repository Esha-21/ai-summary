import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../api/axios";

const Icon = ({ path, size = 18 }) => (
  <svg width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d={path} />
  </svg>
);

const PATHS = {
  back: "M10 19l-7-7m0 0l7-7m-7 7h18",
  check: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
  pending: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
  user: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  calendar: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  summary: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  risk: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
  insight: "M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z",
  task: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
  nextSteps: "M13 7l5 5m0 0l-5 5m5-5H6",
};

const SENTIMENT_STYLE = {
  Positive: { bg: "rgba(34,211,165,0.12)", border: "rgba(34,211,165,0.28)", color: "#22d3a5", emoji: "😊" },
  Neutral: { bg: "rgba(79,142,247,0.12)", border: "rgba(79,142,247,0.28)", color: "#4f8ef7", emoji: "😐" },
  Negative: { bg: "rgba(239,68,68,0.12)", border: "rgba(239,68,68,0.28)", color: "#ef4444", emoji: "😟" },
};

const Card = ({ title, iconPath, iconClass, children, rightBadge }) => (
  <div className="glass-card" style={{ padding: 26 }}>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div className={iconClass} style={{ width: 32, height: 32, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Icon path={iconPath} size={15} />
        </div>
        <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: "0.95rem", color: "var(--text-primary)" }}>
          {title}
        </h2>
      </div>
      {rightBadge}
    </div>
    {children}
  </div>
);

const MeetingDetails = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [completing, setCompleting] = useState(null);

  const fetchMeeting = async () => {
    try {
      const r = await api.get(`/meetings/${id}`);
      setData(r.data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => { fetchMeeting(); }, [id]);

  const handleComplete = async (taskId) => {
    try {
      setCompleting(taskId);
      await api.patch(`/tasks/${taskId}`, { status: "Completed" });
      await fetchMeeting();
    } catch (e) {
      console.error(e);
    } finally {
      setCompleting(null);
    }
  };

  if (!data) {
    return (
      <div className="animate-fade-in">
        <div className="shimmer" style={{ height: 36, width: 280, borderRadius: 10, marginBottom: 32 }} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="shimmer" style={{ height: i <= 2 ? 160 : 200, borderRadius: 16, gridColumn: i === 1 ? "1 / -1" : "auto" }} />
          ))}
        </div>
      </div>
    );
  }

  const { meeting, tasks } = data;
  const completed = tasks?.filter(t => t.status === "Completed").length ?? 0;
  const total = tasks?.length ?? 0;
  const rate = total ? Math.round((completed / total) * 100) : 0;
  const sent = SENTIMENT_STYLE[meeting.sentiment] ?? SENTIMENT_STYLE.Neutral;

  return (
    <div>
      {/* Header */}
      <div className="animate-fade-in-up" style={{ marginBottom: 28 }}>
        <Link
          to="/meetings"
          style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--text-secondary)", fontSize: "0.85rem", textDecoration: "none", marginBottom: 14, transition: "color 0.2s" }}
          onMouseEnter={e => e.currentTarget.style.color = "var(--accent-blue)"}
          onMouseLeave={e => e.currentTarget.style.color = "var(--text-secondary)"}
        >
          <Icon path={PATHS.back} size={15} /> Back to Meetings
        </Link>

        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.03em" }}>
              {meeting.title}
            </h1>
            {meeting.createdAt && (
              <p style={{ display: "flex", alignItems: "center", gap: 5, color: "var(--text-secondary)", fontSize: "0.8rem", marginTop: 6 }}>
                <Icon path={PATHS.calendar} size={13} />
                {new Date(meeting.createdAt).toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
              </p>
            )}

            {/* Room meta: duration + participants */}
            <div style={{ display: "flex", gap: 16, marginTop: 10, flexWrap: "wrap" }}>
              {meeting.duration > 0 && (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "rgba(79,142,247,0.1)", border: "1px solid rgba(79,142,247,0.22)", color: "#4f8ef7", borderRadius: 20, padding: "3px 12px", fontSize: "0.75rem", fontWeight: 600 }}>
                  ⏱ {Math.floor(meeting.duration / 60)}m {meeting.duration % 60}s
                </span>
              )}
              {meeting.participantsCount > 0 && (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "rgba(155,89,245,0.1)", border: "1px solid rgba(155,89,245,0.22)", color: "#9b59f5", borderRadius: 20, padding: "3px 12px", fontSize: "0.75rem", fontWeight: 600 }}>
                  👥 {meeting.participantsCount} participant{meeting.participantsCount !== 1 ? "s" : ""}
                </span>
              )}
              {meeting.roomId && (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "var(--text-secondary)", borderRadius: 20, padding: "3px 12px", fontSize: "0.75rem", fontFamily: "monospace" }}>
                  🔗 {meeting.roomId}
                </span>
              )}
            </div>
          </div>

          {/* Sentiment badge */}
          {meeting.sentiment && (
            <div style={{ background: sent.bg, border: `1px solid ${sent.border}`, borderRadius: 12, padding: "10px 18px", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
              <span style={{ fontSize: "1.4rem" }}>{sent.emoji}</span>
              <div>
                <p style={{ fontSize: "0.7rem", color: "var(--text-secondary)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>Sentiment</p>
                <p style={{ color: sent.color, fontWeight: 700, fontSize: "0.95rem", fontFamily: "'Space Grotesk',sans-serif" }}>{meeting.sentiment}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Summary - full width */}
      <div style={{ marginBottom: 20 }}>
        <Card iconPath={PATHS.summary} iconClass="icon-bg-blue" title="AI Summary">
          <p style={{ color: "var(--text-secondary)", lineHeight: 1.8, fontSize: "0.9rem" }}>
            {meeting.summary}
          </p>
        </Card>
      </div>

      {/* 2-col: decisions + task progress */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>

        {/* Decisions */}
        {meeting.decisions?.length > 0 && (
          <Card iconPath={PATHS.check} iconClass="icon-bg-green" title="Key Decisions">
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {meeting.decisions.map((d, i) => (
                <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <div style={{ width: 20, height: 20, borderRadius: "50%", background: "rgba(34,211,165,0.15)", color: "#22d3a5", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.68rem", fontWeight: 700, flexShrink: 0, marginTop: 2 }}>
                    {i + 1}
                  </div>
                  <p style={{ color: "var(--text-secondary)", fontSize: "0.87rem", lineHeight: 1.65 }}>{d}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Task progress */}
        {total > 0 && (
          <Card iconPath={PATHS.task} iconClass="icon-bg-purple" title="Task Progress" rightBadge={
            <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 800, fontSize: "1.3rem", color: rate === 100 ? "#22d3a5" : "#4f8ef7" }}>{rate}%</span>
          }>
            <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginBottom: 10 }}>{completed} of {total} completed</p>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${rate}%`, background: rate === 100 ? "linear-gradient(90deg,#22d3a5,#059669)" : "linear-gradient(90deg,#4f8ef7,#9b59f5)" }} />
            </div>
          </Card>
        )}
      </div>

      {/* 2-col: Risks + Insights */}
      {((meeting.risks?.length > 0) || (meeting.insights?.length > 0)) && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>

          {/* ⚠️ Risks */}
          {meeting.risks?.length > 0 && (
            <Card
              iconPath={PATHS.risk}
              iconClass="icon-bg-orange"
              title="Risk Detection"
              rightBadge={
                <span style={{ background: "rgba(249,115,22,0.15)", color: "#f97316", border: "1px solid rgba(249,115,22,0.3)", padding: "2px 10px", borderRadius: 20, fontSize: "0.72rem", fontWeight: 700 }}>
                  {meeting.risks.length} risk{meeting.risks.length !== 1 ? "s" : ""}
                </span>
              }
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {meeting.risks.map((r, i) => (
                  <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", background: "rgba(249,115,22,0.05)", border: "1px solid rgba(249,115,22,0.12)", borderRadius: 9, padding: "10px 12px" }}>
                    <span style={{ fontSize: "0.85rem", flexShrink: 0, marginTop: 1 }}>⚠️</span>
                    <p style={{ color: "var(--text-secondary)", fontSize: "0.86rem", lineHeight: 1.65 }}>{r}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* 💡 Insights */}
          {meeting.insights?.length > 0 && (
            <Card iconPath={PATHS.insight} iconClass="icon-bg-purple" title="Smart Insights">
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {meeting.insights.map((ins, i) => (
                  <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", background: "rgba(155,89,245,0.05)", border: "1px solid rgba(155,89,245,0.12)", borderRadius: 9, padding: "10px 12px" }}>
                    <div style={{ width: 20, height: 20, borderRadius: "50%", background: "rgba(155,89,245,0.2)", color: "#9b59f5", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.65rem", fontWeight: 700, flexShrink: 0, marginTop: 1 }}>★</div>
                    <p style={{ color: "var(--text-secondary)", fontSize: "0.86rem", lineHeight: 1.65 }}>{ins}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Next Steps */}
      {meeting.nextSteps?.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <Card
            iconPath={PATHS.nextSteps}
            iconClass="icon-bg-blue"
            title="Next Steps"
            rightBadge={
              <span style={{ background: "rgba(79,142,247,0.15)", color: "#4f8ef7", border: "1px solid rgba(79,142,247,0.3)", padding: "2px 10px", borderRadius: 20, fontSize: "0.72rem", fontWeight: 700 }}>
                {meeting.nextSteps.length} step{meeting.nextSteps.length !== 1 ? "s" : ""}
              </span>
            }
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {meeting.nextSteps.map((step, i) => (
                <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", background: "rgba(79,142,247,0.04)", border: "1px solid rgba(79,142,247,0.12)", borderRadius: 9, padding: "10px 12px" }}>
                  <div style={{ width: 20, height: 20, borderRadius: "50%", background: "rgba(79,142,247,0.2)", color: "#4f8ef7", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.68rem", fontWeight: 700, flexShrink: 0, marginTop: 2 }}>
                    {i + 1}
                  </div>
                  <p style={{ color: "var(--text-secondary)", fontSize: "0.87rem", lineHeight: 1.65 }}>{step}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Action Items */}
      {tasks?.length > 0 && (
        <Card iconPath={PATHS.task} iconClass="icon-bg-blue" title="Action Items">
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {tasks.map((task) => {
              const done = task.status === "Completed";
              return (
                <div key={task._id} style={{ background: done ? "rgba(34,211,165,0.04)" : "rgba(255,255,255,0.025)", border: `1px solid ${done ? "rgba(34,211,165,0.2)" : "var(--border-subtle)"}`, borderRadius: 11, padding: "14px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, transition: "all 0.25s" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 0 }}>
                    <div style={{ color: done ? "#22d3a5" : "#4f8ef7", flexShrink: 0 }}>
                      <Icon path={done ? PATHS.check : PATHS.pending} size={19} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ color: done ? "var(--text-secondary)" : "var(--text-primary)", fontWeight: 500, fontSize: "0.88rem", textDecoration: done ? "line-through" : "none" }}>
                        {task.task}
                      </p>
                      <div style={{ display: "flex", gap: 12, marginTop: 4, flexWrap: "wrap" }}>
                        {task.assignedTo && (
                          <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                            <Icon path={PATHS.user} size={11} /> {task.assignedTo}
                          </span>
                        )}
                        {task.deadline && (
                          <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                            <Icon path={PATHS.calendar} size={11} />
                            {new Date(task.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {done ? (
                    <span className="badge-completed">Completed</span>
                  ) : (
                    <button className="btn-success" onClick={() => handleComplete(task._id)} disabled={completing === task._id} style={{ flexShrink: 0 }}>
                      {completing === task._id ? "Saving…" : "Mark Done"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
};

export default MeetingDetails;