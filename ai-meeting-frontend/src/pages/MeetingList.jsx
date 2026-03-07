import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

const Icon = ({ path, size = 16 }) => (
  <svg width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d={path} />
  </svg>
);

const PATHS = {
  search: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z",
  calendar: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  risk: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
  arrow: "M9 5l7 7-7 7",
  plus: "M12 4v16m8-8H4",
};

const SENTIMENT_STYLE = {
  Positive: { bg: "rgba(34,211,165,0.12)", color: "#22d3a5", border: "rgba(34,211,165,0.25)", emoji: "😊" },
  Neutral: { bg: "rgba(79,142,247,0.12)", color: "#4f8ef7", border: "rgba(79,142,247,0.25)", emoji: "😐" },
  Negative: { bg: "rgba(239,68,68,0.12)", color: "#ef4444", border: "rgba(239,68,68,0.25)", emoji: "😟" },
};

const SentimentPill = ({ sentiment }) => {
  if (!sentiment) return null;
  const s = SENTIMENT_STYLE[sentiment] ?? SENTIMENT_STYLE.Neutral;
  return (
    <span style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}`, padding: "3px 11px", borderRadius: 20, fontSize: "0.72rem", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5, flexShrink: 0, whiteSpace: "nowrap" }}>
      {s.emoji} {sentiment}
    </span>
  );
};

const FILTER_OPTIONS = ["All", "Positive", "Neutral", "Negative"];

const MeetingsList = () => {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    api.get("/meetings")
      .then(r => setMeetings(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = meetings.filter(m => {
    const matchSearch = m.title?.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "All" || m.sentiment === filter;
    return matchSearch && matchFilter;
  });

  return (
    <div>
      {/* Header */}
      <div className="animate-fade-in-up" style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 16, marginBottom: 16 }}>
          <div>
            <h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.03em" }}>
              Meeting History
            </h1>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: 2 }}>
              {meetings.length} AI-summarized meeting{meetings.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        {/* Search + sentiment filter */}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
            <div style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--text-secondary)", pointerEvents: "none" }}>
              <Icon path={PATHS.search} size={15} />
            </div>
            <input className="input-dark" placeholder="Search meetings…" value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 40, paddingTop: 10, paddingBottom: 10, fontSize: "0.88rem" }} />
          </div>

          {/* Filter tabs */}
          <div style={{ display: "flex", gap: 6, background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-subtle)", borderRadius: 12, padding: 4 }}>
            {FILTER_OPTIONS.map(opt => (
              <button
                key={opt}
                onClick={() => setFilter(opt)}
                style={{
                  padding: "6px 14px", borderRadius: 9, border: "none", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600, transition: "all 0.2s",
                  background: filter === opt ? "linear-gradient(135deg,#4f8ef7,#9b59f5)" : "transparent",
                  color: filter === opt ? "white" : "var(--text-secondary)",
                }}
              >
                {opt === "Positive" ? "😊" : opt === "Neutral" ? "😐" : opt === "Negative" ? "😟" : ""} {opt}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Skeleton */}
      {loading && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {[1, 2, 3, 4].map(i => <div key={i} className="shimmer" style={{ height: 88, borderRadius: 14 }} />)}
        </div>
      )}

      {/* Empty */}
      {!loading && filtered.length === 0 && (
        <div className="glass-card" style={{ padding: "56px 24px", textAlign: "center" }}>
          <p style={{ fontSize: "2rem", marginBottom: 10 }}>🗂️</p>
          <p style={{ color: "var(--text-primary)", fontWeight: 600, marginBottom: 6 }}>No meetings found</p>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
            {search || filter !== "All" ? "Try adjusting your search or filter" : "Create your first meeting to get started"}
          </p>
          {!search && filter === "All" && (
            <Link to="/create" className="btn-primary" style={{ display: "inline-flex", marginTop: 20, textDecoration: "none", padding: "10px 20px", fontSize: "0.88rem" }}>
              <span>+ New Meeting</span>
            </Link>
          )}
        </div>
      )}

      {/* Meeting rows */}
      {!loading && filtered.length > 0 && (
        <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filtered.map((meeting, i) => (
            <Link
              key={meeting._id}
              to={`/meetings/${meeting._id}`}
              className="meeting-row"
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, textDecoration: "none" }}
            >
              {/* Left: Avatar + info */}
              <div style={{ display: "flex", alignItems: "center", gap: 14, flex: 1, minWidth: 0 }}>
                <div style={{ width: 42, height: 42, borderRadius: 11, flexShrink: 0, background: `linear-gradient(135deg,hsl(${(i * 47) % 360},65%,55%),hsl(${(i * 47 + 60) % 360},65%,42%))`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "1rem", color: "white", fontFamily: "'Space Grotesk',sans-serif" }}>
                  {meeting.title?.charAt(0)?.toUpperCase() || "M"}
                </div>
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ color: "var(--text-primary)", fontWeight: 600, fontSize: "0.92rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {meeting.title}
                  </h3>
                  <div style={{ display: "flex", gap: 12, marginTop: 4, alignItems: "center", flexWrap: "wrap" }}>
                    {meeting.createdAt && (
                      <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "0.74rem", color: "var(--text-secondary)" }}>
                        <Icon path={PATHS.calendar} size={11} />
                        {new Date(meeting.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </span>
                    )}
                    {meeting.risks?.length > 0 && (
                      <span style={{ display: "flex", alignItems: "center", gap: 3, fontSize: "0.72rem", color: "#f97316", fontWeight: 600 }}>
                        <Icon path={PATHS.risk} size={11} /> {meeting.risks.length} risk{meeting.risks.length !== 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Sentiment + status + arrow */}
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                <SentimentPill sentiment={meeting.sentiment} />
                <span className="status-badge status-completed">Summarized</span>
                <div style={{ color: "var(--text-secondary)" }}><Icon path={PATHS.arrow} /></div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default MeetingsList;