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
  tasks:    "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
  check:    "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
  pending:  "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
  risk:     "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
  insight:  "M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z",
  overdue:  "M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  arrow:    "M13 7l5 5m0 0l-5 5m5-5H6",
};

const SENTIMENT_MAP = {
  Positive: { color: "#059669", bg: "#ECFDF5", border: "#A7F3D0", emoji: "😊" },
  Neutral:  { color: "#2D8CFF", bg: "#EFF6FF", border: "#BFDBFE", emoji: "😐" },
  Negative: { color: "#DC2626", bg: "#FEF2F2", border: "#FECACA", emoji: "😟" },
};

const StatCard = ({ label, value, icon, iconClass, accent, trend, delay }) => (
  <div className={`glass-card animate-fade-in-up ${delay}`} style={{ padding: "20px 22px" }}>
    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
      <div className={iconClass} style={{ width: 38, height: 38, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Icon path={icon} size={18} />
      </div>
      {trend && (
        <span style={{ fontSize: "0.72rem", fontWeight: 600, color: "#059669", background: "#ECFDF5", padding: "2px 7px", borderRadius: 20 }}>
          {trend}
        </span>
      )}
    </div>
    <p style={{ fontSize: "1.9rem", fontWeight: 800, color: accent || "var(--text-primary)", lineHeight: 1, fontFamily: "'Space Grotesk',sans-serif", marginBottom: 4 }}>
      {value ?? "—"}
    </p>
    <p style={{ fontSize: "0.8rem", fontWeight: 500, color: "var(--text-secondary)" }}>{label}</p>
  </div>
);

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [upcoming, setUpcoming] = useState([]);

  useEffect(() => {
    api.get("/dashboard/stats").then(r => setStats(r.data)).catch(console.error);
    api.get("/schedule/upcoming").then(r => setUpcoming(r.data)).catch(() => {});
  }, []);

  if (!stats) {
    return (
      <div className="animate-fade-in">
        <div style={{ marginBottom: 28 }}>
          <div className="shimmer" style={{ height: 32, width: 220, borderRadius: 8, marginBottom: 8 }} />
          <div className="shimmer" style={{ height: 16, width: 160, borderRadius: 6 }} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 16, marginBottom: 24 }}>
          {[1,2,3,4,5].map(i => <div key={i} className="shimmer" style={{ height: 100, borderRadius: 12 }} />)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: 20 }}>
          <div className="shimmer" style={{ height: 300, borderRadius: 12 }} />
          <div className="shimmer" style={{ height: 300, borderRadius: 12 }} />
        </div>
      </div>
    );
  }

  const completionRate = stats.totalTasks
    ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0;
  const totalSentiment = (stats.sentiment?.positive ?? 0) + (stats.sentiment?.neutral ?? 0) + (stats.sentiment?.negative ?? 0);

  const doughnutData = {
    labels: ["Completed", "Pending", "Overdue"],
    datasets: [{
      data: [stats.completedTasks, Math.max(0, stats.pendingTasks - (stats.overdueTasks || 0)), stats.overdueTasks || 0],
      backgroundColor: ["#10B981", "#2D8CFF", "#EF4444"],
      borderWidth: 2, borderColor: "#fff",
      hoverOffset: 4,
    }],
  };

  const sentimentData = {
    labels: ["Positive", "Neutral", "Negative"],
    datasets: [{
      label: "Meetings",
      data: [stats.sentiment?.positive ?? 0, stats.sentiment?.neutral ?? 0, stats.sentiment?.negative ?? 0],
      backgroundColor: ["#10B981", "#2D8CFF", "#EF4444"],
      borderRadius: 6, borderSkipped: false,
    }],
  };

  const chartOptions = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: {
      x: { ticks: { color: "#9CA3AF", font: { size: 11 } }, grid: { color: "#F3F4F6" } },
      y: { ticks: { color: "#9CA3AF", stepSize: 1, font: { size: 11 } }, grid: { color: "#F3F4F6" }, beginAtZero: true },
    },
  };

  return (
    <div>
      {/* Header */}
      <div className="animate-fade-in-up" style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.6rem", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.02em" }}>
          Dashboard
        </h1>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", marginTop: 4 }}>
          Welcome back! Here's your meeting intelligence overview.
        </p>
      </div>

      {/* Stats Row 1 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 16, marginBottom: 16 }}>
        <StatCard label="Total Meetings" value={stats.totalMeetings} icon={ICONS.meetings} iconClass="icon-bg-blue" trend="+12%" delay="delay-100" />
        <StatCard label="Total Tasks" value={stats.totalTasks} icon={ICONS.tasks} iconClass="icon-bg-purple" delay="delay-200" />
        <StatCard label="Completed" value={stats.completedTasks} icon={ICONS.check} iconClass="icon-bg-green" accent="#059669" delay="delay-300" />
        <StatCard label="Pending" value={stats.pendingTasks} icon={ICONS.pending} iconClass="icon-bg-orange" accent="#D97706" delay="delay-400" />
        <StatCard label="Scheduled" value={upcoming.length} icon={ICONS.meetings} iconClass="icon-bg-blue" accent="#2D8CFF" delay="delay-500" />
      </div>

      {/* Stats Row 2 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16, marginBottom: 20 }}>
        <StatCard label="Overdue Tasks" value={stats.overdueTasks} icon={ICONS.overdue} iconClass="icon-bg-red" accent="#DC2626" delay="delay-100" />
        <StatCard label="Meetings with Risks" value={stats.meetingsWithRisks} icon={ICONS.risk} iconClass="icon-bg-orange" delay="delay-200" />
        <StatCard label="AI Insights Generated" value={stats.totalInsights} icon={ICONS.insight} iconClass="icon-bg-purple" delay="delay-300" />
      </div>

      {/* Completion Rate */}
      <div className="glass-card animate-fade-in-up delay-300" style={{ padding: "20px 24px", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24 }}>
          <div style={{ flexShrink: 0 }}>
            <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", fontWeight: 600, marginBottom: 4 }}>Task Completion Rate</p>
            <p style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 800, fontSize: "2rem", color: "var(--text-primary)", lineHeight: 1 }}>
              {completionRate}%
            </p>
          </div>
          <div style={{ flex: 1, maxWidth: 480 }}>
            <div className="progress-bar" style={{ height: 8, marginBottom: 8 }}>
              <div className="progress-fill" style={{ width: `${completionRate}%` }} />
            </div>
            <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
              {stats.completedTasks} of {stats.totalTasks} tasks completed · {stats.overdueTasks} overdue
            </p>
          </div>
        </div>
      </div>

      {/* Sentiment Breakdown */}
      {totalSentiment > 0 && (
        <div className="glass-card animate-fade-in-up delay-300" style={{ padding: "20px 24px", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: "0.95rem", color: "var(--text-primary)" }}>
              Sentiment Breakdown
            </h2>
            <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>{totalSentiment} meetings analysed</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
            {Object.entries(SENTIMENT_MAP).map(([key, s]) => {
              const count = stats.sentiment?.[key.toLowerCase()] ?? 0;
              const pct = totalSentiment ? Math.round((count / totalSentiment) * 100) : 0;
              return (
                <div key={key} style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 10, padding: "14px 16px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                    <span style={{ fontSize: "1.1rem" }}>{s.emoji}</span>
                    <span style={{ fontSize: "0.72rem", fontWeight: 600, color: s.color }}>{pct}%</span>
                  </div>
                  <p style={{ color: s.color, fontWeight: 800, fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.5rem", lineHeight: 1, marginBottom: 2 }}>{count}</p>
                  <p style={{ color: s.color, fontSize: "0.78rem", fontWeight: 600 }}>{key}</p>
                  <div style={{ height: 4, background: "rgba(0,0,0,0.08)", borderRadius: 2, marginTop: 10, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${pct}%`, background: s.color, borderRadius: 2, transition: "width 1s ease" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Charts */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: 20, marginBottom: 20 }}>
        <div className="glass-card animate-fade-in-up delay-400" style={{ padding: "22px 20px" }}>
          <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: "0.92rem", color: "var(--text-primary)", marginBottom: 16 }}>
            Task Status
          </h2>
          <Doughnut data={doughnutData} options={{ cutout: "68%", plugins: { legend: { position: "bottom", labels: { color: "#6B7280", padding: 14, font: { size: 12 } } } } }} />
        </div>

        <div className="glass-card animate-fade-in-up delay-500" style={{ padding: "22px 20px" }}>
          <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: "0.92rem", color: "var(--text-primary)", marginBottom: 16 }}>
            Sentiment Distribution
          </h2>
          <Bar data={sentimentData} options={chartOptions} />
        </div>
      </div>

      {/* Upcoming Meetings */}
      <div className="glass-card animate-fade-in-up delay-500" style={{ overflow: "hidden" }}>
        <div style={{ padding: "18px 22px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--border)" }}>
          <div>
            <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: "0.95rem", color: "var(--text-primary)" }}>
              Upcoming Meetings
            </h2>
            <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: 2 }}>Scheduled & live sessions</p>
          </div>
          <Link to="/scheduled" className="btn-sm btn-sm-ghost">
            View all <Icon path={ICONS.arrow} size={12} />
          </Link>
        </div>

        {upcoming.length === 0 ? (
          <div style={{ padding: "32px 24px", textAlign: "center" }}>
            <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
              <Icon path={ICONS.meetings} size={22} />
            </div>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", fontWeight: 500 }}>No upcoming meetings</p>
            <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", marginTop: 4 }}>Use the New Meeting button to schedule one</p>
          </div>
        ) : (
          <table className="schedule-table">
            <thead>
              <tr>
                <th style={{ paddingLeft: 22, paddingTop: 12 }}>Meeting</th>
                <th>Scheduled At</th>
                <th>Participants</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {upcoming.slice(0, 5).map((m) => (
                <tr key={m._id}>
                  <td style={{ fontWeight: 600, paddingLeft: 22 }}>{m.title}</td>
                  <td style={{ color: "var(--text-secondary)", fontSize: "0.84rem" }}>
                    {new Date(m.scheduledAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </td>
                  <td style={{ color: "var(--text-secondary)", fontSize: "0.84rem" }}>
                    {m.invitedEmails.length > 0 ? `${m.invitedEmails.length} invited` : "—"}
                  </td>
                  <td>
                    <span className={`status-badge status-${m.status}`}>
                      {m.status === "ongoing" ? "Live" : m.status.charAt(0).toUpperCase() + m.status.slice(1)}
                    </span>
                  </td>
                  <td>
                    <Link to={`/join/${m.roomId}`} className="btn-sm btn-sm-primary">
                      Join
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
