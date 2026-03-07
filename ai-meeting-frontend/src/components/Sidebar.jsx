import { Link, useLocation } from "react-router-dom";

// Generate a short random room ID like "abc123" to use as a default quick-join
function randomRoomId() {
    return Math.random().toString(36).substring(2, 8);
}
// Create once per sidebar mount so the ID stays stable while navigating
const DEFAULT_ROOM = randomRoomId();

const navItems = [
    {
        to: "/",
        icon: (
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
        ),
        label: "Dashboard",
    },
    {
        to: "/create",
        icon: (
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
        ),
        label: "New Meeting",
    },
    // {
    //     to: "/record",
    //     icon: (
    //         <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    //             <path strokeLinecap="round" strokeLinejoin="round" d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3zM19 10a7 7 0 01-14 0M12 19v4m-4 0h8" />
    //         </svg>
    //     ),
    //     label: "🎤 Live Record",
    // },
    {
        to: "/meetings",
        icon: (
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
        ),
        label: "All Meetings",
    },
    // Phase 2: WebRTC room quick-join
    {
        to: `/room/${DEFAULT_ROOM}`,
        matchPrefix: "/room/",    // used for active detection below
        icon: (
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8h2a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2v-8a2 2 0 012-2h2m5-4v8m0-8L9 6m3-2l3 2" />
            </svg>
        ),
        label: "🎙️ Join Room",
    },
];

const Sidebar = () => {
    const location = useLocation();

    return (
        <aside className="sidebar">
            {/* Logo */}
            <div className="mb-10 px-2">
                <div className="flex items-center gap-3 mb-1">
                    <div
                        style={{
                            width: 38,
                            height: 38,
                            borderRadius: 10,
                            background: "linear-gradient(135deg, #4f8ef7, #9b59f5)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                        }}
                    >
                        <svg width="20" height="20" fill="white" viewBox="0 0 24 24">
                            <path d="M12 2a5 5 0 110 10A5 5 0 0112 2zm0 12c5.33 0 8 2.67 8 4v2H4v-2c0-1.33 2.67-4 8-4z" opacity="0.3" />
                            <path d="M9 11.75C6.34 11.75 1 13.08 1 15.75V18h16v-2.25C17 13.08 11.66 11.75 9 11.75zM4.34 16c.84-.58 2.87-1.25 4.66-1.25s3.82.67 4.66 1.25H4.34zM9 10c1.93 0 3.5-1.57 3.5-3.5S10.93 3 9 3 5.5 4.57 5.5 6.5 7.07 10 9 10zm9.74 1.86C19.48 12.48 20 13.35 20 14.5V17h3v-2.5c0-1.55-2.37-2.57-3.26-2.64z" />
                        </svg>
                    </div>
                    <div>
                        <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: "1rem", color: "var(--text-primary)", letterSpacing: "-0.02em" }}>
                            MeetAI
                        </p>
                        <p style={{ fontSize: "0.7rem", color: "var(--text-secondary)", fontWeight: 500 }}>Summarizer Pro</p>
                    </div>
                </div>
            </div>

            {/* Nav */}
            <nav style={{ display: "flex", flexDirection: "column", gap: "4px", flex: 1 }}>
                <p style={{ fontSize: "0.7rem", fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em", paddingLeft: "16px", marginBottom: "8px" }}>
                    Navigation
                </p>
                {navItems.map((item) => {
                    const active = item.matchPrefix
                        ? location.pathname.startsWith(item.matchPrefix)
                        : location.pathname === item.to;
                    return (
                        <Link key={item.label} to={item.to} className={`nav-item${active ? " active" : ""}`}>
                            <span style={{ opacity: active ? 1 : 0.6 }}>{item.icon}</span>
                            {item.label}
                        </Link>
                    );
                })}
            </nav>

            {/* Bottom */}
            <div
                style={{
                    background: "linear-gradient(135deg, rgba(79,142,247,0.1), rgba(155,89,245,0.1))",
                    border: "1px solid rgba(79,142,247,0.15)",
                    borderRadius: "12px",
                    padding: "16px",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                    <div
                        style={{
                            width: 32,
                            height: 32,
                            borderRadius: "50%",
                            background: "linear-gradient(135deg, #4f8ef7, #22d3a5)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "0.85rem",
                            fontWeight: 700,
                            color: "white",
                        }}
                    >
                        AI
                    </div>
                    <div>
                        <p style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--text-primary)" }}>AI Powered</p>
                        <p style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>GPT Summarizer</p>
                    </div>
                </div>
                <div style={{ height: 4, background: "rgba(255,255,255,0.06)", borderRadius: 2, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: "72%", background: "linear-gradient(90deg, #4f8ef7, #9b59f5)", borderRadius: 2 }} />
                </div>
                <p style={{ fontSize: "0.68rem", color: "var(--text-secondary)", marginTop: 6 }}>72% capacity used</p>
            </div>
        </aside>
    );
};

export default Sidebar;
