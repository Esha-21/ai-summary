import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

const Icon = ({ path, size = 16 }) => (
  <svg width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d={path} />
  </svg>
);

const PATHS = {
  calendar: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  video:    "M15 10l4.553-2.069A1 1 0 0121 8.82v6.362a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z",
  trash:    "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16",
  users:    "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
};

const StatusBadge = ({ status }) => {
  const map = {
    scheduled: { cls: "status-badge status-scheduled", label: "Scheduled" },
    ongoing:   { cls: "status-badge status-ongoing",   label: "Live" },
    completed: { cls: "status-badge status-completed", label: "Completed" },
  };
  const { cls, label } = map[status] || map.scheduled;
  return <span className={cls}>{label}</span>;
};

const FILTER_TABS = ["All", "scheduled", "ongoing", "completed"];
const TAB_LABELS  = { All: "All", scheduled: "Scheduled", ongoing: "Live", completed: "Completed" };

const ScheduledMeetings = () => {
  const [meetings, setMeetings]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [filter, setFilter]       = useState("All");
  const [deletingId, setDeletingId] = useState(null);

  const fetchMeetings = () => {
    setLoading(true);
    api.get("/schedule").then(r => setMeetings(r.data)).catch(console.error).finally(() => setLoading(false));
  };
  useEffect(() => { fetchMeetings(); }, []);

  const filtered = filter === "All" ? meetings : meetings.filter(m => m.status === filter);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this scheduled meeting?")) return;
    setDeletingId(id);
    try {
      await api.delete(`/schedule/${id}`);
      setMeetings(prev => prev.filter(m => m._id !== id));
    } catch (e) { console.error(e); }
    finally { setDeletingId(null); }
  };

  const formatDate = (d) =>
    new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <div>
      {/* Header */}
      <div className="animate-fade-in-up" style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.6rem", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.02em" }}>
          Scheduled Meetings
        </h1>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", marginTop: 4 }}>
          {meetings.length} meeting{meetings.length !== 1 ? "s" : ""} scheduled
        </p>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: "flex", gap: 4, marginBottom: 20, background: "#F3F4F6", borderRadius: 10, padding: 4, width: "fit-content" }}>
        {FILTER_TABS.map(t => (
          <button key={t} onClick={() => setFilter(t)}
            style={{
              padding: "6px 16px", borderRadius: 7, border: "none", cursor: "pointer",
              fontSize: "0.82rem", fontWeight: 600, transition: "all 0.15s",
              background: filter === t ? "white" : "transparent",
              color: filter === t ? "var(--text-primary)" : "var(--text-secondary)",
              boxShadow: filter === t ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
            }}
          >
            {TAB_LABELS[t]}
          </button>
        ))}
      </div>

      {/* Skeleton */}
      {loading && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[1,2,3].map(i => <div key={i} className="shimmer" style={{ height: 68, borderRadius: 10 }} />)}
        </div>
      )}

      {/* Empty */}
      {!loading && filtered.length === 0 && (
        <div className="glass-card" style={{ padding: "52px 24px", textAlign: "center" }}>
          <div style={{ width: 52, height: 52, borderRadius: "50%", background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
            <Icon path={PATHS.calendar} size={24} />
          </div>
          <p style={{ color: "var(--text-primary)", fontWeight: 600, marginBottom: 6 }}>No meetings found</p>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>
            Use the "New Meeting" button in the sidebar to schedule one
          </p>
        </div>
      )}

      {/* Table */}
      {!loading && filtered.length > 0 && (
        <div className="glass-card animate-fade-in" style={{ overflow: "hidden" }}>
          <table className="schedule-table">
            <thead>
              <tr>
                <th style={{ paddingLeft: 22, paddingTop: 14, paddingBottom: 12 }}>Meeting</th>
                <th>Scheduled At</th>
                <th>Participants</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(meeting => (
                <tr key={meeting._id}>
                  <td style={{ paddingLeft: 22 }}>
                    <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>{meeting.title}</div>
                    <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: 2, fontFamily: "monospace" }}>
                      #{meeting.roomId}
                    </div>
                  </td>
                  <td style={{ color: "var(--text-secondary)", fontSize: "0.84rem" }}>
                    {formatDate(meeting.scheduledAt)}
                  </td>
                  <td>
                    {meeting.invitedEmails.length > 0 ? (
                      <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                        <Icon path={PATHS.users} size={12} />
                        {meeting.invitedEmails.length} invited
                      </div>
                    ) : (
                      <span style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>—</span>
                    )}
                  </td>
                  <td><StatusBadge status={meeting.status} /></td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      {meeting.status !== "completed" && (
                        <Link to={`/join/${meeting.roomId}`} className="btn-sm btn-sm-primary">
                          <Icon path={PATHS.video} size={11} /> Join
                        </Link>
                      )}
                      <button onClick={() => handleDelete(meeting._id)} disabled={deletingId === meeting._id}
                        className="btn-sm btn-sm-ghost"
                        style={{ opacity: deletingId === meeting._id ? 0.5 : 1, color: "#EF4444", borderColor: "#FECACA" }}
                      >
                        <Icon path={PATHS.trash} size={11} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ScheduledMeetings;
