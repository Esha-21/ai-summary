// ──────────────────────────────────────────────────────────────────────────────
// src/components/ParticipantPanel.jsx
//
// Phase 6: Dynamic participant list panel.
// Receives the `participants` array from useWebRTC (sourced from the server's
// "participant-list" event) and the local user's name so it can label "You".
//
// Props:
//   participants    – [{ id, name }]  current room roster from socket server
//   localName       – string          the local user's own display name
//   isConnected     – bool            whether the P2P connection is established
// ──────────────────────────────────────────────────────────────────────────────

export default function ParticipantPanel({ participants = [], localName = "You", isConnected }) {
    return (
        <div className="participant-panel">
            {/* Header */}
            <div className="participant-header">
                <span className="participant-header-icon">👥</span>
                <span className="participant-header-title">Participants</span>
                <span className="participant-count">{participants.length || 1}</span>
            </div>

            {/* List */}
            <div className="participant-list">
                {/* Local user is always shown first */}
                <div className="participant-item animate-slide-in">
                    <div className="participant-avatar" style={{ background: "#2D8CFF" }}>
                        {localName.charAt(0).toUpperCase()}
                    </div>
                    <div className="participant-info">
                        <span className="participant-name">{localName}</span>
                        <span className="participant-you-tag">You</span>
                    </div>
                    <span className="participant-status-dot connected" />
                </div>

                {/* Remote participants from the server roster (excluding the local socket) */}
                {participants
                    .filter((p) => p.name !== localName || participants.filter(x => x.name === localName).length > 1)
                    .map((p, idx) => (
                        <div key={p.id || idx} className="participant-item animate-slide-in" style={{ animationDelay: `${idx * 0.05}s` }}>
                            <div className="participant-avatar" style={{ background: avatarColor(p.name) }}>
                                {p.name ? p.name.charAt(0).toUpperCase() : "?"}
                            </div>
                            <div className="participant-info">
                                <span className="participant-name">{p.name || "Guest"}</span>
                            </div>
                            <span className={`participant-status-dot ${isConnected ? "connected" : "waiting"}`} />
                        </div>
                    ))}

                {/* If no peer has joined yet */}
                {participants.length <= 1 && (
                    <div className="participant-empty">
                        <span>Waiting for others to join…</span>
                    </div>
                )}
            </div>
        </div>
    );
}

/** Generate a deterministic accent color from a name string */
function avatarColor(name = "") {
    const colors = [
        "#7C3AED", "#059669", "#D97706", "#DC2626",
        "#0891B2", "#9333EA", "#16A34A", "#EA580C",
    ];
    let hash = 0;
    for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) & 0xffffffff;
    return colors[Math.abs(hash) % colors.length];
}
