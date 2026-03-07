// components/Topbar.jsx
// Fixed top navigation bar — SaaS-style navigation

import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import ScheduleMeetingModal from "./ScheduleMeetingModal";

const Icon = ({ path, size = 16 }) => (
    <svg width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
);

const PATHS = {
    home: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
    meetings: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
    calendar: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
    plus: "M12 4v16m8-8H4",
    lightning: "M13 10V3L4 14h7v7l9-11h-7z",
};

const navLinks = [
    { to: "/", label: "Dashboard", icon: PATHS.home, exact: true },
    { to: "/meetings", label: "Meetings", icon: PATHS.meetings },
    { to: "/scheduled", label: "Scheduled", icon: PATHS.calendar },
];

const Topbar = ({ onScheduled }) => {
    const location = useLocation();
    const [modalOpen, setModalOpen] = useState(false);

    const handleScheduled = (meeting) => {
        setModalOpen(false);
        if (onScheduled) onScheduled(meeting);
    };

    return (
        <>
            <header className="topbar">
                {/* Brand */}
                <Link to="/" className="topbar-brand">
                    <div className="topbar-logo">
                        <Icon path={PATHS.lightning} size={16} />
                    </div>
                    <span className="topbar-name">MeetAI</span>
                </Link>

                {/* Nav links */}
                <nav className="topbar-nav">
                    {navLinks.map(({ to, label, icon, exact }) => {
                        const active = exact
                            ? location.pathname === to
                            : location.pathname.startsWith(to);
                        return (
                            <Link
                                key={to}
                                to={to}
                                className={`topbar-link${active ? " active" : ""}`}
                            >
                                <Icon path={icon} size={14} />
                                {label}
                            </Link>
                        );
                    })}
                </nav>

                {/* Right actions */}
                <div className="topbar-actions">
                    <div
                        style={{
                            fontSize: "0.72rem",
                            color: "var(--text-secondary)",
                            background: "rgba(16,185,129,0.12)",
                            border: "1px solid rgba(16,185,129,0.25)",
                            color: "#10b981",
                            padding: "3px 10px",
                            borderRadius: 20,
                            fontWeight: 600,
                            display: "flex",
                            alignItems: "center",
                            gap: 5,
                        }}
                    >
                        <span
                            style={{
                                width: 6,
                                height: 6,
                                borderRadius: "50%",
                                background: "#10b981",
                                display: "inline-block",
                                animation: "pulse-glow 2s ease-in-out infinite",
                            }}
                        />
                        AI Active
                    </div>

                    <button
                        onClick={() => setModalOpen(true)}
                        className="btn-primary"
                        style={{
                            padding: "8px 18px",
                            fontSize: "0.84rem",
                            borderRadius: 10,
                            display: "flex",
                            alignItems: "center",
                            gap: 7,
                        }}
                    >
                        <span style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "center", gap: 7 }}>
                            <Icon path={PATHS.plus} size={14} />
                            Schedule Meeting
                        </span>
                    </button>
                </div>
            </header>

            {modalOpen && (
                <ScheduleMeetingModal
                    onClose={() => setModalOpen(false)}
                    onSuccess={handleScheduled}
                />
            )}
        </>
    );
};

export default Topbar;
