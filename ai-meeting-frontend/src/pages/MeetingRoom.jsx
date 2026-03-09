import { useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useWebRTC } from "../hooks/useWebRTC";
import ChatPanel from "../components/ChatPanel";
import ReactionsBar from "../components/ReactionsBar";

const SvgIcon = ({ d, size = 18 }) => (
    <svg width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
);

const ICONS = {
    mic:       "M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z",
    micOff:    "M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z",
    camera:    "M15 10l4.553-2.069A1 1 0 0121 8.82v6.362a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z",
    cameraOff: "M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h11a2 2 0 012 2v3",
    monitor:   "M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2h-2",
    brain:     "M13 10V3L4 14h7v7l9-11h-7z",
    phone:     "M16 8l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M5 3a2 2 0 00-2 2v1c0 8.284 6.716 15 15 15h1a2 2 0 002-2v-3.28a1 1 0 00-.684-.948l-4.493-1.498a1 1 0 00-1.21.502l-1.13 2.257a11.042 11.042 0 01-5.516-5.517l2.257-1.128a1 1 0 00.502-1.21L9.228 3.683A1 1 0 008.279 3H5z",
    lightning: "M13 10V3L4 14h7v7l9-11h-7z",
};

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
    const navigate  = useNavigate();
    const location  = useLocation();

    // Participant name from join page (router state) or sessionStorage fallback
    const participantName = location.state?.participantName
        || (() => { try { return JSON.parse(sessionStorage.getItem("meetai_participant"))?.name || "You"; } catch { return "You"; } })();

    const joinLink = `${window.location.origin}/join/${roomId}`;
    const [linkCopied, setLinkCopied] = useState(false);

    const handleCopyLink = () => {
        navigator.clipboard.writeText(joinLink).then(() => {
            setLinkCopied(true);
            setTimeout(() => setLinkCopied(false), 2000);
        });
    };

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
        <div className="room-page">
            {/* ── Room topbar ─────────────────────────────────────────────────── */}
            <div className="room-topbar">
                <div className="sidebar-logo" style={{ width: 28, height: 28, borderRadius: 7, flexShrink: 0 }}>
                    <SvgIcon d={ICONS.lightning} size={13} />
                </div>
                <span className="room-title">Meeting Room</span>
                <span className="room-id-badge">{roomId}</span>
                <span
                    className="room-status-pill"
                    style={{ background: `${statusInfo.color}22`, color: statusInfo.color, borderColor: `${statusInfo.color}44` }}
                >
                    <span className="status-dot" style={{ background: statusInfo.color }} />
                    {statusInfo.label}
                </span>
                {isRecording && (
                    <span className="recording-badge">
                        <span className="rec-dot" /> REC
                    </span>
                )}
            </div>

        <div className="room-layout">
            {/* ── LEFT: main video + controls ─────────────────────────────────── */}
            <div className="room-main">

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
                            {participantName} {isSharing && <span className="sharing-badge">🖥️ Sharing</span>}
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

                {/* Waiting hint — shareable join link */}
                {status === "waiting" && (
                    <div className="room-hint-card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                        <span>Share this link to invite someone:</span>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 }}>
                            <span className="mono" style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "0.78rem" }}>
                                {joinLink}
                            </span>
                            <button
                                onClick={handleCopyLink}
                                style={{ flexShrink: 0, padding: "4px 11px", borderRadius: 7, border: "1px solid var(--border-default)", background: "rgba(255,255,255,0.06)", color: linkCopied ? "#22C55E" : "var(--text-secondary)", cursor: "pointer", fontSize: "0.75rem", fontWeight: 600, whiteSpace: "nowrap" }}
                            >
                                {linkCopied ? "Copied!" : "Copy link"}
                            </button>
                        </div>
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
                        <SvgIcon d={isMuted ? ICONS.micOff : ICONS.mic} />
                        <span>{isMuted ? "Unmute" : "Mute"}</span>
                    </button>

                    {/* Camera */}
                    <button
                        className={`ctrl-btn ${!cameraOn ? "ctrl-btn-danger" : ""}`}
                        onClick={toggleCamera}
                        disabled={status === "idle" || status === "error"}
                        title={cameraOn ? "Turn camera off" : "Turn camera on"}
                    >
                        <SvgIcon d={cameraOn ? ICONS.camera : ICONS.cameraOff} />
                        <span>{cameraOn ? "Camera" : "No Cam"}</span>
                    </button>

                    {/* Screen Share */}
                    <button
                        className={`ctrl-btn ${isSharing ? "ctrl-btn-active" : ""}`}
                        onClick={toggleScreenShare}
                        disabled={status !== "connected"}
                        title={isSharing ? "Stop sharing" : "Share screen"}
                    >
                        <SvgIcon d={ICONS.monitor} />
                        <span>{isSharing ? "Stop" : "Share"}</span>
                    </button>

                    <div className="ctrl-separator" />

                    {/* End & Summarise */}
                    <button
                        className="ctrl-btn ctrl-btn-end"
                        onClick={handleEndMeeting}
                        disabled={status !== "connected" || isSummarizing}
                        title="End meeting and generate AI summary"
                    >
                        <SvgIcon d={ICONS.brain} />
                        <span>End &amp; AI</span>
                    </button>

                    {/* Leave */}
                    <button
                        className="ctrl-btn ctrl-btn-leave"
                        onClick={handleLeave}
                        disabled={isSummarizing}
                        title="Leave without saving summary"
                    >
                        <SvgIcon d={ICONS.phone} />
                        <span>Leave</span>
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
        </div>
    );
}
