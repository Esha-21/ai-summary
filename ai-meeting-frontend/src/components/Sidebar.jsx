import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ScheduleMeetingModal from "./ScheduleMeetingModal";

const Icon = ({ path, size = 15 }) => (
  <svg width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ flexShrink: 0 }}>
    <path strokeLinecap="round" strokeLinejoin="round" d={path} />
  </svg>
);

const PATHS = {
  dashboard: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
  ai:        "M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z",
  calendar:  "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
  settings:  "M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z",
  plus:      "M12 4v16m8-8H4",
  lightning: "M13 10V3L4 14h7v7l9-11h-7z",
  logout:    "M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1",
};

const NAV_ITEMS = [
  { to: "/",          label: "Dashboard",    icon: PATHS.dashboard, exact: true },
  { to: "/meetings",  label: "AI Summaries", icon: PATHS.ai },
  { to: "/scheduled", label: "Schedule",     icon: PATHS.calendar },
  { to: "/settings",  label: "Settings",     icon: PATHS.settings },
];

const Sidebar = () => {
  const location = useLocation();
  const navigate  = useNavigate();
  const { user, logout } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);

  const isActive = (to, exact) =>
    exact ? location.pathname === to : location.pathname.startsWith(to);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const initials = user?.name
    ? user.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()
    : "U";

  return (
    <>
      <aside className="sidebar">
        {/* Brand */}
        <Link to="/" className="sidebar-brand">
          <div className="sidebar-logo">
            <Icon path={PATHS.lightning} size={15} />
          </div>
          <span className="sidebar-name">MeetAI</span>
          <span className="sidebar-badge">PRO</span>
        </Link>

        {/* New Meeting CTA */}
        <div style={{ padding: "12px 10px 8px" }}>
          <button
            onClick={() => setModalOpen(true)}
            className="btn-primary"
            style={{ width: "100%", padding: "9px 14px", fontSize: "0.82rem", display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}
          >
            <span style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "center", gap: 7 }}>
              <Icon path={PATHS.plus} size={13} />
              New Meeting
            </span>
          </button>
        </div>

        {/* Nav */}
        <nav className="sidebar-section">
          <p className="sidebar-section-label">Menu</p>
          {NAV_ITEMS.map(({ to, label, icon, exact }) => (
            <Link
              key={to}
              to={to}
              className={`nav-item${isActive(to, exact) ? " active" : ""}`}
            >
              <Icon path={icon} />
              {label}
            </Link>
          ))}
        </nav>

        <div style={{ flex: 1 }} />

        {/* Footer */}
        <div className="sidebar-footer">
          <button
            onClick={handleLogout}
            style={{
              display: "flex", alignItems: "center", gap: 10, padding: "8px 10px",
              borderRadius: 8, background: "transparent", border: "none", cursor: "pointer",
              color: "var(--text-muted)", fontSize: "0.875rem", fontWeight: 500, width: "100%",
              marginBottom: 6, transition: "all 0.18s",
            }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(239,68,68,0.08)"; e.currentTarget.style.color = "var(--accent-red)"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--text-muted)"; }}
          >
            <Icon path={PATHS.logout} size={15} />
            Sign out
          </button>
          <div className="sidebar-user">
            <div className="sidebar-avatar">{initials}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user?.name || "User"}</div>
              <div className="sidebar-user-role" style={{ fontSize: "0.68rem", color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {user?.email || ""}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {modalOpen && (
        <ScheduleMeetingModal
          onClose={() => setModalOpen(false)}
          onSuccess={() => setModalOpen(false)}
        />
      )}
    </>
  );
};

export default Sidebar;
