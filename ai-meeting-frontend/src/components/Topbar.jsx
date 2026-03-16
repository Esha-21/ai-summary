import { useState, useRef, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

const Icon = ({ path, size = 16 }) => (
  <svg width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d={path} />
  </svg>
);

const PATHS = {
  menu:    "M4 6h16M4 12h16M4 18h16",
  search:  "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z",
  bell:    "M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9",
  settings:"M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z",
  logout:  "M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1",
  chevron: "M19 9l-7 7-7-7",
};

const PAGE_TITLES = {
  "/":          "Dashboard",
  "/meetings":  "AI Summaries",
  "/scheduled": "Scheduled Meetings",
  "/settings":  "Settings",
};

const formatNotificationTime = (isoString) => {
  if (!isoString) return "";

  const target = new Date(isoString);
  const diffMs = target.getTime() - Date.now();
  const diffMinutes = Math.round(diffMs / 60000);
  const absMinutes = Math.abs(diffMinutes);

  if (absMinutes < 1) return "just now";
  if (absMinutes < 60) return diffMinutes >= 0 ? `in ${absMinutes} min` : `${absMinutes} min ago`;

  const absHours = Math.round(absMinutes / 60);
  if (absHours < 24) return diffMinutes >= 0 ? `in ${absHours} hr` : `${absHours} hr ago`;

  const absDays = Math.round(absHours / 24);
  return diffMinutes >= 0 ? `in ${absDays} day${absDays === 1 ? "" : "s"}` : `${absDays} day${absDays === 1 ? "" : "s"} ago`;
};

const Topbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(true);
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    let active = true;

    const loadNotifications = async () => {
      try {
        if (active) setNotifLoading(true);
        const response = await api.get("/schedule/notifications");
        if (active) setNotifications(Array.isArray(response.data) ? response.data : []);
      } catch {
        if (active) setNotifications([]);
      } finally {
        if (active) setNotifLoading(false);
      }
    };

    loadNotifications();
    window.addEventListener("focus", loadNotifications);
    const intervalId = window.setInterval(loadNotifications, 15000);

    return () => {
      active = false;
      window.removeEventListener("focus", loadNotifications);
      window.clearInterval(intervalId);
    };
  }, []);

  const handleLogout = () => { logout(); navigate("/login"); };

  const initials = user?.name
    ? user.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()
    : "U";

  const pageTitle = Object.entries(PAGE_TITLES).find(([path]) =>
    path === "/" ? location.pathname === "/" : location.pathname.startsWith(path)
  )?.[1] || "MeetAI";

  const handleNavigate = (to) => {
    setDropdownOpen(false);
    setNotifOpen(false);
    navigate(to);
  };

  return (
    <header className="topbar">
      <button className="topbar-mobile-menu" type="button" aria-label="Open menu" onClick={onToggleSidebar}>
        <Icon path={PATHS.menu} size={18} />
      </button>

      <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: "0.95rem", color: "var(--text-primary)", whiteSpace: "nowrap" }}>
        {pageTitle}
      </span>

      <div className="topbar-search" style={{ marginLeft: 16 }}>
        <div className="topbar-search-icon">
          <Icon path={PATHS.search} size={13} />
        </div>
        <input className="topbar-search-input" type="text" placeholder="Search meetings, summaries…" />
      </div>

      <div className="topbar-actions">
        <button
          className="btn-sm btn-sm-ghost topbar-scheduled-btn"
          onClick={() => handleNavigate("/scheduled")}
          type="button"
        >
          Scheduled
        </button>

        <div className="topbar-status-pill">
          <span className="topbar-status-dot" />
          AI Active
        </div>

        {/* Notifications */}
        <div ref={notifRef} style={{ position: "relative" }}>
          <button className="topbar-icon-btn" onClick={() => { setNotifOpen(p => !p); setDropdownOpen(false); }} title="Notifications">
            <Icon path={PATHS.bell} size={15} />
            {notifications.length > 0 && <span className="topbar-notif-dot" />}
          </button>
          {notifOpen && (
            <div style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, width: 290, background: "white", border: "1px solid var(--border)", borderRadius: 12, boxShadow: "0 8px 30px rgba(0,0,0,0.12)", padding: 14, animation: "fadeInUp 0.15s ease both", zIndex: 200 }}>
              <p style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--text-muted)", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.06em" }}>Notifications</p>
              {notifLoading && (
                <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", padding: "6px 8px" }}>
                  Loading notifications...
                </p>
              )}
              {!notifLoading && notifications.length === 0 && (
                <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", padding: "6px 8px" }}>
                  No new notifications right now.
                </p>
              )}
              {!notifLoading && notifications.map((n, i) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleNavigate(n.to)}
                  style={{ display: "flex", gap: 10, padding: "9px 8px", borderRadius: 8, background: i === 0 ? "#F9FAFB" : "transparent", marginBottom: 4, width: "100%", border: "none", textAlign: "left", cursor: "pointer" }}
                >
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: n.color || "#2D8CFF", flexShrink: 0, marginTop: 5 }} />
                  <div>
                    <p style={{ fontSize: "0.8rem", color: "var(--text-primary)", lineHeight: 1.4 }}>{n.msg}</p>
                    <p style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: 2 }}>{formatNotificationTime(n.time || n.createdAt)}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Profile dropdown */}
        <div ref={dropdownRef} style={{ position: "relative" }}>
          <button className="topbar-profile" onClick={() => { setDropdownOpen(p => !p); setNotifOpen(false); }}>
            <div className="topbar-avatar">{initials}</div>
            <span className="topbar-profile-name">{user?.name?.split(" ")[0] || "User"}</span>
            <span className="topbar-profile-chevron"><Icon path={PATHS.chevron} size={12} /></span>
          </button>
          {dropdownOpen && (
            <div className="profile-dropdown">
              <div style={{ padding: "8px 10px 10px", borderBottom: "1px solid var(--border)", marginBottom: 4 }}>
                <p style={{ fontSize: "0.84rem", fontWeight: 600, color: "var(--text-primary)" }}>{user?.name}</p>
                <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: 1 }}>{user?.email}</p>
              </div>
              <Link to="/settings" className="profile-dropdown-item" onClick={() => setDropdownOpen(false)}>
                <Icon path={PATHS.settings} size={13} /> Settings
              </Link>
              <hr className="profile-dropdown-divider" />
              <button className="profile-dropdown-item danger" onClick={handleLogout}>
                <Icon path={PATHS.logout} size={13} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;
