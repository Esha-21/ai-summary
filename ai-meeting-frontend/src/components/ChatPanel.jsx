// ──────────────────────────────────────────────────────────────────────────────
// src/components/ChatPanel.jsx
//
// Phase 3: Room-scoped chat panel.
// Renders a scrollable message list and an input bar.
// All state lives in useWebRTC — this component is purely presentational.
// ──────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState } from "react";

export default function ChatPanel({ messages, onSend }) {
    const [draft, setDraft] = useState("");
    const bottomRef = useRef(null);

    // Auto-scroll to the latest message whenever messages change
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    function handleKeyDown(e) {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
        }
    }

    function submit() {
        if (!draft.trim()) return;
        onSend(draft);
        setDraft("");
    }

    return (
        <div className="chat-panel">
            {/* Header */}
            <div className="chat-header">
                <span className="chat-header-icon">💬</span>
                <span className="chat-header-title">Chat</span>
                <span className="chat-count">{messages.length}</span>
            </div>

            {/* Messages */}
            <div className="chat-messages">
                {messages.length === 0 && (
                    <div className="chat-empty">No messages yet. Say hello!</div>
                )}

                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className={`chat-bubble-wrapper ${msg.isLocal ? "local" : "remote"}`}
                    >
                        {!msg.isLocal && (
                            <div className="chat-sender">{msg.sender}</div>
                        )}
                        <div className={`chat-bubble ${msg.isLocal ? "bubble-local" : "bubble-remote"}`}>
                            {msg.text}
                        </div>
                        <div className="chat-timestamp">{msg.timestamp}</div>
                    </div>
                ))}

                {/* Invisible anchor to scroll to */}
                <div ref={bottomRef} />
            </div>

            {/* Input row */}
            <div className="chat-input-row">
                <input
                    className="chat-input"
                    type="text"
                    placeholder="Type a message…"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={handleKeyDown}
                    maxLength={500}
                />
                <button
                    className="chat-send-btn"
                    onClick={submit}
                    disabled={!draft.trim()}
                    title="Send (Enter)"
                >
                    ➤
                </button>
            </div>
        </div>
    );
}
