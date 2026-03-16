import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

const Icon = ({ path, size = 16 }) => (
  <svg width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d={path} />
  </svg>
);

const PATHS = {
  search:   "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z",
  calendar: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  risk:     "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
  arrow:    "M9 5l7 7-7 7",
};

const SENTIMENT_STYLE = {
  Positive: { bg: "#ECFDF5", color: "#059669", border: "#A7F3D0", emoji: "😊" },
  Neutral:  { bg: "#EFF6FF", color: "#2D8CFF", border: "#BFDBFE", emoji: "😐" },
  Negative: { bg: "#FEF2F2", color: "#DC2626", border: "#FECACA", emoji: "😟" },
};

const SentimentPill = ({ sentiment }) => {
  if (!sentiment) return null;
  const s = SENTIMENT_STYLE[sentiment] ?? SENTIMENT_STYLE.Neutral;
  return (
    <span style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}`, padding: "3px 10px", borderRadius: 20, fontSize: "0.72rem", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4, flexShrink: 0, whiteSpace: "nowrap" }}>
      {s.emoji} {sentiment}
    </span>
  );
};

const FILTER_OPTIONS = ["All", "Positive", "Neutral", "Negative"];

const MeetingsList = () => {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState("");
  const [filter, setFilter]     = useState("All");

  useEffect(() => {
    api.get("/meetings").then(r => setMeetings(r.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  const filtered = meetings.filter(m => {
    const matchSearch = m.title?.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "All" || m.sentiment === filter;
    return matchSearch && matchFilter;
  });

  return (
    <div>
      {/* Header */}
      <div className="animate-fade-in-up" style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.6rem", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.02em" }}>
          Meeting History
        </h1>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", marginTop: 4 }}>
          {meetings.length} AI-summarized meeting{meetings.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 20 }}>
        <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
          <div style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", pointerEvents: "none" }}>
            <Icon path={PATHS.search} size={14} />
          </div>
          <input className="input-dark" placeholder="Search meetings…" value={search} onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 38 }} />
        </div>

        <div style={{ display: "flex", gap: 4, background: "#F3F4F6", borderRadius: 10, padding: 4 }}>
          {FILTER_OPTIONS.map(opt => (
            <button key={opt} onClick={() => setFilter(opt)}
              style={{
                padding: "6px 14px", borderRadius: 7, border: "none", cursor: "pointer",
                fontSize: "0.8rem", fontWeight: 600, transition: "all 0.15s",
                background: filter === opt ? "white" : "transparent",
                color: filter === opt ? "var(--text-primary)" : "var(--text-secondary)",
                boxShadow: filter === opt ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
              }}
            >
              {opt === "Positive" ? "😊 " : opt === "Neutral" ? "😐 " : opt === "Negative" ? "😟 " : ""}{opt}
            </button>
          ))}
        </div>
      </div>

      {/* Skeleton */}
      {loading && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[1,2,3,4].map(i => <div key={i} className="shimmer" style={{ height: 76, borderRadius: 10 }} />)}
        </div>
      )}

      {/* Empty */}
      {!loading && filtered.length === 0 && (
        <div className="glass-card" style={{ padding: "56px 24px", textAlign: "center" }}>
          <div style={{ width: 52, height: 52, borderRadius: "50%", background: "#F3F4F6", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
            <Icon path={PATHS.calendar} size={24} />
          </div>
          <p style={{ color: "var(--text-primary)", fontWeight: 600, marginBottom: 6 }}>No meetings found</p>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>
            {search || filter !== "All" ? "Try adjusting your search or filter" : "Create your first meeting to get started"}
          </p>
        </div>
      )}

      {/* List */}
      {!loading && filtered.length > 0 && (
        <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {filtered.map((meeting, i) => (
            <Link key={meeting._id} to={`/meetings/${meeting._id}`} className="meeting-row"
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, textDecoration: "none" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14, flex: 1, minWidth: 0 }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                  background: `hsl(${(i * 47) % 360}, 65%, 92%)`,
                  color: `hsl(${(i * 47) % 360}, 65%, 35%)`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontWeight: 700, fontSize: "0.95rem", fontFamily: "'Space Grotesk',sans-serif"
                }}>
                  {meeting.title?.charAt(0)?.toUpperCase() || "M"}
                </div>
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ color: "var(--text-primary)", fontWeight: 600, fontSize: "0.9rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {meeting.title}
                  </h3>
                  <div style={{ display: "flex", gap: 12, marginTop: 3, alignItems: "center" }}>
                    {meeting.createdAt && (
                      <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "0.76rem", color: "var(--text-muted)" }}>
                        <Icon path={PATHS.calendar} size={11} />
                        {new Date(meeting.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </span>
                    )}
                    {meeting.risks?.length > 0 && (
                      <span style={{ display: "flex", alignItems: "center", gap: 3, fontSize: "0.74rem", color: "#D97706", fontWeight: 600 }}>
                        <Icon path={PATHS.risk} size={11} /> {meeting.risks.length} risk{meeting.risks.length !== 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                <SentimentPill sentiment={meeting.sentiment} />
                <span className="status-badge status-completed" style={{ fontSize: "0.7rem" }}>Summarized</span>
                <div style={{ color: "var(--text-muted)" }}><Icon path={PATHS.arrow} size={14} /></div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default MeetingsList;
