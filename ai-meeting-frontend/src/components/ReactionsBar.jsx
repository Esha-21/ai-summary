// ──────────────────────────────────────────────────────────────────────────────
// src/components/ReactionsBar.jsx
//
// Phase 4: Emoji reaction buttons + floating animation overlay.
//
// Reaction flow:
//   Click 👍  →  sendReaction("👍")  →  hook emits "reaction" via Socket.io
//             →  server forwards to the other peer
//             →  both sides add the emoji to `reactions` state
//             →  CSS @keyframes floatUp lifts & fades it over 2 s
//             →  setTimeout removes it from state automatically
// ──────────────────────────────────────────────────────────────────────────────

const EMOJIS = ["👍", "👏", "❤️", "😂", "🔥"];

export default function ReactionsBar({ onReact, reactions }) {
    return (
        <div className="reactions-container">
            {/* Floating emoji overlays */}
            {reactions.map((r) => (
                <span key={r.id} className="reaction-float">
                    {r.emoji}
                </span>
            ))}

            {/* Emoji picker buttons */}
            <div className="reactions-bar">
                {EMOJIS.map((emoji) => (
                    <button
                        key={emoji}
                        className="btn-react"
                        onClick={() => onReact(emoji)}
                        title={`React with ${emoji}`}
                    >
                        {emoji}
                    </button>
                ))}
            </div>
        </div>
    );
}
