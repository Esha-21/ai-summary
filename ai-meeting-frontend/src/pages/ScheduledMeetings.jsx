// pages/ScheduledMeetings.jsx
// Shows all scheduled meetings with status badges and join links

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
    video: "M15 10l4.553-2.069A1 1 0 0121 8.82v6.362a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z",
    trash: "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16",
    empty: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
    users: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
};

const StatusBadge = ({ status }) => {
    const cls = {
        scheduled: "status-badge status-scheduled",
        ongoing: "status-badge status-ongoing",
        completed: "status-badge status-completed",
    }[status] || "status-badge status-scheduled";

    const label = {
        scheduled: "Scheduled",
        ongoing: "Live",
        completed: "Completed",
    }[status] || status;

    return <span className={cls}>{label}</span>;
};

const FILTER_TABS = ["All", "scheduled", "ongoing", "completed"];

const ScheduledMeetings = () => {
    const [meetings, setMeetings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState("All");
    const [deletingId, setDeletingId] = useState(null);

    const fetchMeetings = () => {
        setLoading(true);
        api.get("/schedule")
            .then((r) => setMeetings(r.data))
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    useEffect(() => { fetchMeetings(); }, []);

    const filtered = filter === "All"
        ? meetings
        : meetings.filter((m) => m.status === filter);

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this scheduled meeting?")) return;
        setDeletingId(id);
        try {
            await api.delete(`/schedule/${id}`);
            setMeetings((prev) => prev.filter((m) => m._id !== id));
        } catch (e) {
            console.error(e);
        } finally {
            setDeletingId(null);
        }
    };

    const formatDate = (d) =>
        new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });

    const tabLabel = (t) => ({ All: "All", scheduled: "Scheduled", ongoing: "Live", completed: "Completed" }[t]);

    return (
        <div>
            {/* Header */}
            <div className="animate-fade-in-up" style={{ marginBottom: 28 }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
                    <div>
                        <h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.03em" }}>
                            Scheduled Meetings
                        </h1>
                        <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: 2 }}>
                            {meetings.length} meeting{meetings.length !== 1 ? "s" : ""} scheduled
                        </p>
                    </div>
                </div>
            </div>

            {/* Filter Tabs */}
            <div style={{ display: "flex", gap: 6, marginBottom: 20, background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-subtle)", borderRadius: 12, padding: 4, width: "fit-content" }}>
                {FILTER_TABS.map((t) => (
                    <button
                        key={t}
                        onClick={() => setFilter(t)}
                        style={{
                            padding: "6px 16px", borderRadius: 9, border: "none", cursor: "pointer",
                            fontSize: "0.82rem", fontWeight: 600, transition: "all 0.2s",
                            background: filter === t ? "linear-gradient(135deg,#3b82f6,#8b5cf6)" : "transparent",
                            color: filter === t ? "white" : "var(--text-secondary)",
                        }}
                    >
                        {tabLabel(t)}
                    </button>
                ))}
            </div>

            {/* Skeleton */}
            {loading && (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {[1, 2, 3].map((i) => <div key={i} className="shimmer" style={{ height: 76, borderRadius: 14 }} />)}
                </div>
            )}

            {/* Empty state */}
            {!loading && filtered.length === 0 && (
                <div className="glass-card" style={{ padding: "56px 24px", textAlign: "center" }}>
                    <p style={{ fontSize: "2rem", marginBottom: 10 }}>📅</p>
                    <p style={{ color: "var(--text-primary)", fontWeight: 600, marginBottom: 6 }}>No meetings found</p>
                    <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
                        Use the "Schedule Meeting" button in the top bar to create one
                    </p>
                </div>
            )}

            {/* Table */}
            {!loading && filtered.length > 0 && (
                <div className="glass-card animate-fade-in" style={{ overflow: "hidden" }}>
                    <table className="schedule-table">
                        <thead>
                            <tr>
                                <th>Meeting</th>
                                <th>Scheduled At</th>
                                <th>Participants</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((meeting) => (
                                <tr key={meeting._id}>
                                    <td>
                                        <div style={{ fontWeight: 600 }}>{meeting.title}</div>
                                        <div style={{ fontSize: "0.73rem", color: "var(--text-secondary)", marginTop: 2, fontFamily: "monospace" }}>
                                            #{meeting.roomId}
                                        </div>
                                    </td>
                                    <td style={{ color: "var(--text-secondary)" }}>
                                        {formatDate(meeting.scheduledAt)}
                                    </td>
                                    <td>
                                        {meeting.invitedEmails.length > 0 ? (
                                            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                                                <Icon path={PATHS.users} size={12} />
                                                {meeting.invitedEmails.length} invite{meeting.invitedEmails.length !== 1 ? "s" : ""}
                                            </div>
                                        ) : (
                                            <span style={{ color: "var(--text-secondary)", fontSize: "0.8rem" }}>—</span>
                                        )}
                                    </td>
                                    <td><StatusBadge status={meeting.status} /></td>
                                    <td>
                                        <div style={{ display: "flex", gap: 6 }}>
                                            {meeting.status !== "completed" && (
                                                <Link
                                                    to={`/join/${meeting.roomId}`}
                                                    className="btn-sm btn-sm-primary"
                                                >
                                                    <Icon path={PATHS.video} size={11} />
                                                    Join
                                                </Link>
                                            )}
                                            <button
                                                onClick={() => handleDelete(meeting._id)}
                                                disabled={deletingId === meeting._id}
                                                className="btn-sm btn-sm-ghost"
                                                style={{ opacity: deletingId === meeting._id ? 0.5 : 1 }}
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
