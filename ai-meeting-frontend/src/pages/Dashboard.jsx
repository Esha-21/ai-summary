import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { Doughnut, Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
} from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

const Icon = ({ path, size = 18 }) => (
  <svg width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d={path} />
  </svg>
);

const ICONS = {
  meetings: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  tasks: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
  check: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
  pending: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
  risk: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
  insight: "M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z",
  ai: "M13 10V3L4 14h7v7l9-11h-7z",
  overdue: "M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
};

const SENTIMENT_MAP = {
  Positive: { color: "#22d3a5", bg: "rgba(34,211,165,0.15)", border: "rgba(34,211,165,0.3)", emoji: "😊" },
  Neutral: { color: "#4f8ef7", bg: "rgba(79,142,247,0.15)", border: "rgba(79,142,247,0.3)", emoji: "😐" },
  Negative: { color: "#ef4444", bg: "rgba(239,68,68,0.15)", border: "rgba(239,68,68,0.3)", emoji: "😟" },
};

const StatCard = ({ label, value, icon, iconClass, accent, delay }) => (
  <div className={`glass-card animate-fade-in-up ${delay}`} style={{ padding: "22px 20px" }}>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
      <p style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
        {label}
      </p>
      <div className={iconClass} style={{ width: 34, height: 34, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon path={icon} size={16} />
      </div>
    </div>
    <p style={{ fontSize: "2rem", fontWeight: 800, color: accent || "var(--text-primary)", lineHeight: 1, fontFamily: "'Space Grotesk',sans-serif" }}>
      {value ?? "—"}
    </p>
  </div>
);

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [upcoming, setUpcoming] = useState([]);

  useEffect(() => {
    api.get("/dashboard/stats").then(r => setStats(r.data)).catch(console.error);
    api.get("/schedule/upcoming").then(r => setUpcoming(r.data)).catch(() => { });
  }, []);

  if (!stats) {
    return (
      <div className="animate-fade-in">
        <div style={{ marginBottom: 32 }}>
          <div className="shimmer" style={{ height: 36, width: 280, borderRadius: 10, marginBottom: 8 }} />
          <div className="shimmer" style={{ height: 18, width: 200, borderRadius: 6 }} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 20, marginBottom: 28 }}>
          {[1, 2, 3, 4].map(i => <div key={i} className="shimmer" style={{ height: 110, borderRadius: 16 }} />)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 20, marginBottom: 28 }}>
          {[1, 2, 3].map(i => <div key={i} className="shimmer" style={{ height: 110, borderRadius: 16 }} />)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: 24 }}>
          <div className="shimmer" style={{ height: 320, borderRadius: 16 }} />
          <div className="shimmer" style={{ height: 320, borderRadius: 16 }} />
        </div>
      </div>
    );
  }

  const completionRate = stats.totalTasks
    ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
    : 0;

  const totalSentiment = (stats.sentiment?.positive ?? 0) + (stats.sentiment?.neutral ?? 0) + (stats.sentiment?.negative ?? 0);

  /* chart data */
  const doughnutData = {
    labels: ["Completed", "Pending", "Overdue"],
    datasets: [{
      data: [stats.completedTasks, stats.pendingTasks - (stats.overdueTasks || 0), stats.overdueTasks || 0],
      backgroundColor: ["#22d3a5", "#4f8ef7", "#ef4444"],
      borderWidth: 0,
      hoverOffset: 6,
    }],
  };

  const sentimentData = {
    labels: ["Positive", "Neutral", "Negative"],
    datasets: [{
      label: "Meetings",
      data: [stats.sentiment?.positive ?? 0, stats.sentiment?.neutral ?? 0, stats.sentiment?.negative ?? 0],
      backgroundColor: ["rgba(34,211,165,0.75)", "rgba(79,142,247,0.75)", "rgba(239,68,68,0.75)"],
      borderRadius: 8,
      borderSkipped: false,
    }],
  };

  const chartOptions = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: {
      x: { ticks: { color: "#8b9bc9" }, grid: { color: "rgba(255,255,255,0.03)" } },
      y: { ticks: { color: "#8b9bc9", stepSize: 1 }, grid: { color: "rgba(255,255,255,0.04)" }, beginAtZero: true },
    },
  };

  return (
    <div>
      {/* Header */}
      <div className="animate-fade-in-up" style={{ marginBottom: 32 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 4 }}>
          <div style={{ width: 42, height: 42, borderRadius: 12, background: "linear-gradient(135deg,#4f8ef7,#9b59f5)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon path={ICONS.ai} size={22} />
          </div>
          <div>
            <h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.75rem", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.03em" }}>
              Dashboard
            </h1>
            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginTop: 2 }}>
              AI Meeting Intelligence Overview
            </p>
          </div>
        </div>
      </div>

      {/* ── Row 1: Core stats ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 20, marginBottom: 20 }}>
        <StatCard label="Total Meetings" value={stats.totalMeetings} icon={ICONS.meetings} iconClass="icon-bg-blue" delay="delay-100" />
        <StatCard label="Total Tasks" value={stats.totalTasks} icon={ICONS.tasks} iconClass="icon-bg-purple" delay="delay-200" />
        <StatCard label="Completed" value={stats.completedTasks} icon={ICONS.check} iconClass="icon-bg-green" delay="delay-300" accent="#22d3a5" />
        <StatCard label="Pending" value={stats.pendingTasks} icon={ICONS.pending} iconClass="icon-bg-orange" delay="delay-400" />
        <StatCard label="Scheduled" value={upcoming.length} icon={ICONS.calendar ?? ICONS.meetings} iconClass="icon-bg-blue" delay="delay-500" accent="#3b82f6" />
      </div>

      {/* ── Row 2: Intelligence stats ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 20, marginBottom: 24 }}>
        <StatCard label="Overdue Tasks" value={stats.overdueTasks} icon={ICONS.overdue} iconClass="icon-bg-red" delay="delay-100" accent="#ef4444" />
        <StatCard label="Meetings with Risks" value={stats.meetingsWithRisks} icon={ICONS.risk} iconClass="icon-bg-orange" delay="delay-200" accent="#f97316" />
        <StatCard label="AI Insights Generated" value={stats.totalInsights} icon={ICONS.insight} iconClass="icon-bg-purple" delay="delay-300" />
      </div>

      {/* ── Completion rate banner ── */}
      <div className="animate-fade-in-up delay-300" style={{ background: "linear-gradient(135deg,rgba(79,142,247,0.1),rgba(155,89,245,0.1))", border: "1px solid rgba(79,142,247,0.18)", borderRadius: 16, padding: "18px 26px", marginBottom: 24, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20 }}>
        <div>
          <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>Task Completion Rate</p>
          <p style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 800, fontSize: "1.9rem", color: "var(--text-primary)" }}>
            {completionRate}%
          </p>
        </div>
        <div style={{ flex: 1, maxWidth: 420 }}>
          <div className="progress-bar">
            <div className="progress-fill animate-gradient-x" style={{ width: `${completionRate}%`, background: "linear-gradient(90deg,#4f8ef7,#9b59f5,#22d3a5)" }} />
          </div>
          <p style={{ fontSize: "0.72rem", color: "var(--text-secondary)", marginTop: 8 }}>
            {stats.completedTasks} of {stats.totalTasks} tasks completed · {stats.overdueTasks} overdue
          </p>
        </div>
      </div>

      {/* ── Sentiment breakdown ── */}
      {totalSentiment > 0 && (
        <div className="glass-card animate-fade-in-up delay-300" style={{ padding: "22px 26px", marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
            <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: "1rem", color: "var(--text-primary)" }}>
              🎭 Sentiment Breakdown
            </h2>
            <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>{totalSentiment} meetings analysed</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
            {Object.entries(SENTIMENT_MAP).map(([key, s]) => {
              const count = stats.sentiment?.[key.toLowerCase()] ?? 0;
              const pct = totalSentiment ? Math.round((count / totalSentiment) * 100) : 0;
              return (
                <div key={key} style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 12, padding: "14px 16px" }}>
                  <p style={{ fontSize: "1.1rem", marginBottom: 4 }}>{s.emoji}</p>
                  <p style={{ color: s.color, fontWeight: 700, fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.4rem" }}>{count}</p>
                  <p style={{ color: s.color, fontSize: "0.78rem", fontWeight: 600 }}>{key} · {pct}%</p>
                  <div style={{ height: 4, background: "rgba(255,255,255,0.08)", borderRadius: 2, marginTop: 8, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${pct}%`, background: s.color, borderRadius: 2, transition: "width 1s ease" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Charts row ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: 24, marginBottom: 28 }}>
        {/* Task Doughnut (includes overdue) */}
        <div className="glass-card animate-fade-in-up delay-400" style={{ padding: "26px 22px" }}>
          <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: "1rem", color: "var(--text-primary)", marginBottom: 18 }}>
            Task Status
          </h2>
          <Doughnut data={doughnutData} options={{ cutout: "70%", plugins: { legend: { position: "bottom", labels: { color: "#8b9bc9", padding: 14, font: { size: 12 } } } } }} />
        </div>

        {/* Sentiment bar */}
        <div className="glass-card animate-fade-in-up delay-500" style={{ padding: "26px 22px" }}>
          <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: "1rem", color: "var(--text-primary)", marginBottom: 18 }}>
            Sentiment Distribution
          </h2>
          <Bar data={sentimentData} options={chartOptions} />
        </div>
      </div>

      {/* ── Upcoming Scheduled Meetings ── */}
      <div className="glass-card animate-fade-in-up delay-500" style={{ overflow: "hidden" }}>
        <div style={{ padding: "22px 24px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: "1rem", color: "var(--text-primary)" }}>
              📅 Upcoming Meetings
            </h2>
            <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: 2 }}>Scheduled &amp; live sessions</p>
          </div>
          <Link to="/scheduled" className="btn-sm btn-sm-ghost" style={{ fontSize: "0.78rem" }}>View all →</Link>
        </div>

        {upcoming.length === 0 ? (
          <div style={{ padding: "28px 24px", textAlign: "center" }}>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>No upcoming meetings — use the Schedule Meeting button to create one</p>
          </div>
        ) : (
          <table className="schedule-table" style={{ marginBottom: 8 }}>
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
              {upcoming.slice(0, 5).map((m) => (
                <tr key={m._id}>
                  <td style={{ fontWeight: 600 }}>{m.title}</td>
                  <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>
                    {new Date(m.scheduledAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </td>
                  <td style={{ color: "var(--text-secondary)", fontSize: "0.82rem" }}>
                    {m.invitedEmails.length > 0 ? `${m.invitedEmails.length} invite${m.invitedEmails.length > 1 ? "s" : ""}` : "—"}
                  </td>
                  <td>
                    <span className={`status-badge status-${m.status}`}>
                      {m.status === "ongoing" ? "Live" : m.status.charAt(0).toUpperCase() + m.status.slice(1)}
                    </span>
                  </td>
                  <td>
                    <Link to={`/room/${m.roomId}`} className="btn-sm btn-sm-primary">
                      Join →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Dashboard;