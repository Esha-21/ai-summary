import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ScheduleMeetingModal from "./ScheduleMeetingModal";

const Icon = ({ path, size = 16 }) => (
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
  video:     "M15 10l4.553-2.069A1 1 0 0121 8.82v6.362a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z",
  logout:    "M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1",
};

const NAV_ITEMS = [
  { to: "/",          label: "Dashboard",    icon: PATHS.dashboard, exact: true },
  { to: "/meetings",  label: "AI Summaries", icon: PATHS.ai },
  { to: "/scheduled", label: "Schedule",     icon: PATHS.calendar },
  { to: "/settings",  label: "Settings",     icon: PATHS.settings },
];

const Sidebar = ({ isOpen = false, onClose }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);

  const isActive = (to, exact) =>
    exact ? location.pathname === to : location.pathname.startsWith(to);

  const handleLogout = () => { logout(); navigate("/login"); };

  const initials = user?.name
    ? user.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()
    : "U";

  return (
    <>
      <aside className={`sidebar${isOpen ? " open" : ""}`}>
        {/* Brand */}
        <Link to="/" className="sidebar-brand" onClick={onClose}>
          <div className="sidebar-logo">
            <Icon path={PATHS.video} size={16} />
          </div>
          <span className="sidebar-name">MeetAI</span>
          <span className="sidebar-badge">PRO</span>
        </Link>

        {/* New Meeting CTA */}
        <div style={{ padding: "14px 12px 10px" }}>
          <button
            onClick={() => {
              setModalOpen(true);
              onClose?.();
            }}
            className="btn-primary"
            style={{ width: "100%", padding: "10px 14px", fontSize: "0.84rem", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, borderRadius: 8 }}
          >
            <Icon path={PATHS.plus} size={14} />
            New Meeting
          </button>
        </div>

        {/* Nav */}
        <nav className="sidebar-section">
          <p className="sidebar-section-label">Main Menu</p>
          {NAV_ITEMS.map(({ to, label, icon, exact }) => (
            <Link
              key={to}
              to={to}
              onClick={onClose}
              className={`nav-item${isActive(to, exact) ? " active" : ""}`}
            >
              <Icon path={icon} size={16} />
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
              display: "flex", alignItems: "center", gap: 9, padding: "9px 12px",
              borderRadius: 8, background: "transparent", border: "none", cursor: "pointer",
              color: "var(--text-secondary)", fontSize: "0.875rem", fontWeight: 500, width: "100%",
              marginBottom: 8, transition: "all 0.15s", fontFamily: "'Inter',sans-serif",
            }}
            onMouseEnter={e => { e.currentTarget.style.background = "#FEF2F2"; e.currentTarget.style.color = "#DC2626"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--text-secondary)"; }}
          >
            <Icon path={PATHS.logout} size={15} />
            Sign out
          </button>

          <div className="sidebar-user">
            <div className="sidebar-avatar">{initials}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user?.name || "User"}</div>
              <div className="sidebar-user-role">{user?.email || ""}</div>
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
