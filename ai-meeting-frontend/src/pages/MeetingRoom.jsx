// ──────────────────────────────────────────────────────────────────────────────
// src/pages/MeetingRoom.jsx
//
// Phase 1 : video grid
// Phase 2 : screen share
// Phase 3 : ChatPanel
// Phase 4 : ReactionsBar
// Phase 5 : End Meeting → upload → AI summary → redirect to /meeting/:id
// ──────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useWebRTC } from "../hooks/useWebRTC";
import ChatPanel from "../components/ChatPanel";
import ReactionsBar from "../components/ReactionsBar";

// ── Status badge config ────────────────────────────────────────────────────────
const STATUS_CONFIG = {
    idle: { label: "Initialising…", color: "#6B7280" },
    connecting: { label: "Connecting…", color: "#F59E0B" },
    waiting: { label: "Waiting for peer…", color: "#3B82F6" },
    connected: { label: "Connected ✓", color: "#10B981" },
    disconnected: { label: "Peer disconnected", color: "#EF4444" },
    error: { label: "Camera/Mic denied ✗", color: "#EF4444" },
};

export default function MeetingRoom() {
    const { roomId } = useParams();
    const navigate = useNavigate();

    // Local error display (only shown when summary generation fails)
    const [errorMsg, setErrorMsg] = useState(null);

    const {
        // Phase 1 – video
        localVideoRef,
        remoteVideoRef,
        cameraOn,
        toggleCamera,

        // Phase 2 – screen share
        isSharing,
        toggleScreenShare,

        // Phase 3 – chat
        messages,
        sendMessage,

        // Phase 4 – reactions
        reactions,
        sendReaction,

        // Phase 5 – meeting end
        isRecording,
        isSummarizing,
        summaryError,
        endMeeting,

        // Shared
        status,
        isMuted,
        toggleMute,
        leaveRoom,
    } = useWebRTC(roomId);

    const statusInfo = STATUS_CONFIG[status] || STATUS_CONFIG.idle;

    // ── Leave without summary ───────────────────────────────────────────────────
    function handleLeave() {
        leaveRoom();
        navigate("/");
    }

    // ── End meeting — upload audio, generate summary, redirect ─────────────────
    //
    // Phase 5 flow:
    //   1. endMeeting() stops the AudioContext recorder, gets the Blob
    //   2. leaveRoom() is called inside endMeeting() to tear down tracks + socket
    //   3. Blob is POSTed to /api/room/end (Whisper → Groq → MongoDB)
    //   4. We navigate to /meeting/:id on success
    //
    async function handleEndMeeting() {
        setErrorMsg(null);
        try {
            const meetingId = await endMeeting();
            navigate(`/meeting/${meetingId}`);
        } catch (err) {
            setErrorMsg(
                err.message || "Something went wrong generating the summary. Please try again."
            );
        }
    }

    // ── Summarizing overlay ─────────────────────────────────────────────────────
    if (isSummarizing) {
        return (
            <div className="summarizing-overlay">
                <div className="summarizing-card">
                    <div className="summarizing-spinner" />
                    <h2 className="summarizing-title">Generating AI Summary…</h2>
                    <p className="summarizing-sub">
                        Transcribing audio · Extracting insights · Saving to dashboard
                    </p>
                    <p className="summarizing-sub" style={{ opacity: 0.5, fontSize: "0.75rem", marginTop: 8 }}>
                        This usually takes 10–30 seconds
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="room-layout">
            {/* ── LEFT: main video + controls ─────────────────────────────────── */}
            <div className="room-main">

                {/* Header */}
                <div className="room-header">
                    <h1 className="room-title">📹 Meeting Room</h1>
                    <span className="room-id-badge">Room: {roomId}</span>

                    {/* Live status pill */}
                    <span
                        className="room-status-pill"
                        style={{
                            background: `${statusInfo.color}22`,
                            color: statusInfo.color,
                            borderColor: `${statusInfo.color}55`,
                        }}
                    >
                        <span className="status-dot" style={{ background: statusInfo.color }} />
                        {statusInfo.label}
                    </span>

                    {/* Phase 5: recording indicator */}
                    {isRecording && (
                        <span className="recording-badge">
                            <span className="rec-dot" />
                            REC
                        </span>
                    )}
                </div>

                {/* Error banner (summary failure) */}
                {(errorMsg || summaryError) && (
                    <div className="room-error-banner">
                        ⚠️ {errorMsg || summaryError}
                        <button
                            className="room-error-dismiss"
                            onClick={() => setErrorMsg(null)}
                        >
                            ✕
                        </button>
                    </div>
                )}

                {/* ── Phase 1: Video Grid ──────────────────────────────────────── */}
                <div className="video-grid">
                    {/* Local self-preview */}
                    <div className="video-tile">
                        <video
                            ref={localVideoRef}
                            autoPlay
                            playsInline
                            muted
                            className={`video-el ${!cameraOn ? "video-off" : ""}`}
                        />
                        {!cameraOn && <div className="video-placeholder">📷</div>}
                        <div className="video-label">
                            You {isSharing && <span className="sharing-badge">🖥️ Sharing</span>}
                        </div>
                    </div>

                    {/* Remote peer */}
                    <div className="video-tile">
                        <video
                            ref={remoteVideoRef}
                            autoPlay
                            playsInline
                            className="video-el"
                        />
                        {status !== "connected" && (
                            <div className="video-placeholder remote-placeholder">
                                {status === "waiting" ? "⏳ Waiting…" : "👤"}
                            </div>
                        )}
                        <div className="video-label">Peer</div>

                        {/* Phase 4: reactions overlay */}
                        <ReactionsBar onReact={sendReaction} reactions={reactions} />
                    </div>
                </div>

                {/* Waiting hint */}
                {status === "waiting" && (
                    <div className="room-hint-card">
                        Share this Room ID with your peer:&nbsp;
                        <strong className="mono">{roomId}</strong>
                    </div>
                )}

                {/* ── Controls bar ─────────────────────────────────────────────── */}
                <div className="room-controls">
                    {/* Mute */}
                    <button
                        className={`ctrl-btn ${isMuted ? "ctrl-btn-danger" : ""}`}
                        onClick={toggleMute}
                        disabled={status === "idle" || status === "error"}
                        title={isMuted ? "Unmute" : "Mute"}
                    >
                        {isMuted ? "🔇" : "🎙️"}
                        <span>{isMuted ? "Unmute" : "Mute"}</span>
                    </button>

                    {/* Camera */}
                    <button
                        className={`ctrl-btn ${!cameraOn ? "ctrl-btn-danger" : ""}`}
                        onClick={toggleCamera}
                        disabled={status === "idle" || status === "error"}
                        title={cameraOn ? "Turn camera off" : "Turn camera on"}
                    >
                        {cameraOn ? "📷" : "📷"}
                        <span>{cameraOn ? "Camera" : "No Cam"}</span>
                    </button>

                    {/* Screen Share */}
                    <button
                        className={`ctrl-btn ${isSharing ? "ctrl-btn-active" : ""}`}
                        onClick={toggleScreenShare}
                        disabled={status !== "connected"}
                        title={isSharing ? "Stop sharing" : "Share screen"}
                    >
                        🖥️
                        <span>{isSharing ? "Stop" : "Share"}</span>
                    </button>

                    {/* ── Phase 5: End Meeting (primary) ──────────────────────── */}
                    {/*                                                             */}
                    {/* Only available when connected and not already summarizing.  */}
                    {/* This starts the full upload → AI → redirect flow.           */}
                    <button
                        className="ctrl-btn ctrl-btn-end"
                        onClick={handleEndMeeting}
                        disabled={status !== "connected" || isSummarizing}
                        title="End meeting and generate AI summary"
                    >
                        🧠 <span>End &amp; Summarise</span>
                    </button>

                    {/* Leave (secondary — exits without generating a summary) */}
                    <button
                        className="ctrl-btn ctrl-btn-leave"
                        onClick={handleLeave}
                        disabled={isSummarizing}
                        title="Leave without saving summary"
                    >
                        📴 <span>Leave</span>
                    </button>
                </div>

                {/* Architecture explainer */}
                {(status === "waiting" || status === "connected") && (
                    <details className="room-explainer">
                        <summary className="explainer-summary">
                            ℹ️ How this works (WebRTC Architecture)
                        </summary>
                        <ol className="explainer-steps">
                            <li>
                                <span className="step-num">1</span>
                                <div>
                                    <strong>Media capture</strong> — <code>getUserMedia(&#123;audio,video&#125;)</code> opens camera + mic as a <em>MediaStream</em>.
                                </div>
                            </li>
                            <li>
                                <span className="step-num">2</span>
                                <div>
                                    <strong>Signaling</strong> — Offer/Answer SDP and ICE candidates relay through Socket.io. The server never decodes them.
                                </div>
                            </li>
                            <li>
                                <span className="step-num">3</span>
                                <div>
                                    <strong>P2P stream</strong> — Once ICE succeeds, audio+video travel peer-to-peer (DTLS-SRTP encrypted).
                                </div>
                            </li>
                            <li>
                                <span className="step-num">4</span>
                                <div>
                                    <strong>Screen share</strong> — <code>getDisplayMedia()</code> gives a screen track. <code>sender.replaceTrack()</code> swaps it without renegotiating SDP.
                                </div>
                            </li>
                            <li>
                                <span className="step-num">5</span>
                                <div>
                                    <strong>Recording</strong> — Web Audio API mixes local + remote streams into one <code>AudioContext</code> destination, then <code>MediaRecorder</code> captures it as a single Blob uploaded on meeting end.
                                </div>
                            </li>
                        </ol>
                    </details>
                )}
            </div>

            {/* ── RIGHT: Chat panel ────────────────────────────────────────────── */}
            <ChatPanel messages={messages} onSend={sendMessage} />
        </div>
    );
}
