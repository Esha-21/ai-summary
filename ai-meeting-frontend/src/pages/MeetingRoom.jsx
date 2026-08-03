// ──────────────────────────────────────────────────────────────────────────────
// src/pages/MeetingRoom.jsx
//
// Main meeting room page.
// Integrates video grid, controls bar, chat panel, participant list,
// join link sharing, meeting timer, connection status, and AI summary flow.
// ──────────────────────────────────────────────────────────────────────────────

import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useWebRTC } from "../hooks/useWebRTC";
import ChatPanel from "../components/ChatPanel";
import ReactionsBar from "../components/ReactionsBar";
import ParticipantPanel from "../components/ParticipantPanel";
import api from "../api/axios";
import { completeScheduledMeeting } from "../api/roomApi";

// ── Inline SVG icon helper ─────────────────────────────────────────────────────
const SvgIcon = ({ d, size = 20 }) => (
  <svg width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

const ICONS = {
  mic: "M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z",
  micOff: "M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z",
  camera: "M15 10l4.553-2.069A1 1 0 0121 8.82v6.362a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z",
  cameraOff: "M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h11a2 2 0 012 2v3",
  monitor: "M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2h-2",
  brain: "M13 10V3L4 14h7v7l9-11h-7z",
  phone: "M16 8l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M5 3a2 2 0 00-2 2v1c0 8.284 6.716 15 15 15h1a2 2 0 002-2v-3.28a1 1 0 00-.684-.948l-4.493-1.498a1 1 0 00-1.21.502l-1.13 2.257a11.042 11.042 0 01-5.516-5.517l2.257-1.128a1 1 0 00.502-1.21L9.228 3.683A1 1 0 008.279 3H5z",
  video: "M15 10l4.553-2.069A1 1 0 0121 8.82v6.362a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z",
  copy: "M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3",
  check: "M5 13l4 4L19 7",
  users: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
  clock: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
};

// ── Connection status config ───────────────────────────────────────────────────
const STATUS_CONFIG = {
  idle: { label: "Initialising…", color: "#6B7280" },
  connecting: { label: "Connecting…", color: "#F59E0B" },
  waiting: { label: "Waiting for peer…", color: "#2D8CFF" },
  connected: { label: "Connected", color: "#10B981" },
  disconnected: { label: "Peer disconnected", color: "#EF4444" },
  reconnecting: { label: "Reconnecting…", color: "#F59E0B" },
  error: { label: "Camera/Mic denied", color: "#EF4444" },
};

/** Format seconds → MM:SS or HH:MM:SS */
function formatTimer(secs) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

// ─────────────────────────────────────────────────────────────────────────────
export default function MeetingRoom() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // Participant name — from navigation state or sessionStorage fallback
  const participantName =
    location.state?.participantName ||
    (() => { try { return JSON.parse(sessionStorage.getItem("meetai_participant"))?.name || "You"; } catch { return "You"; } })();

  const joinLink = `${window.location.origin}/join/${roomId}`;
  const [linkCopied, setLinkCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [scheduledMeetingId, setScheduledMeetingId] = useState(null);
  const [showParticipants, setShowParticipants] = useState(false);

  // Fetch scheduled meeting ID by roomId so we can mark it complete on exit
  useEffect(() => {
    api.get("/schedule").then((r) => {
      const m = r.data.find((m) => m.roomId === roomId && m.status !== "completed");
      if (m) setScheduledMeetingId(m._id);
    }).catch(() => { });
  }, [roomId]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(joinLink).then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2500);
    });
  };

  // Initialise WebRTC with the local participant name
  const {
    localVideoRef, remoteVideoRef, cameraOn, toggleCamera,
    isSharing, toggleScreenShare,
    messages, sendMessage,
    reactions, sendReaction,
    isRecording, isSummarizing, summaryError, endMeeting,
    status, isMuted, toggleMute, leaveRoom,
    peerName, participants, meetingTimer,
  } = useWebRTC(roomId, participantName);

  const statusInfo = STATUS_CONFIG[status] || STATUS_CONFIG.idle;

  async function handleLeave() {
    leaveRoom();
    if (scheduledMeetingId) {
      try { await completeScheduledMeeting(scheduledMeetingId); } catch { /* non-blocking */ }
    }
    navigate("/");
  }

  async function handleEndMeeting() {
    setErrorMsg(null);
    try {
      const meetingId = await endMeeting();
      if (scheduledMeetingId) {
        try { await completeScheduledMeeting(scheduledMeetingId, meetingId); } catch { /* non-blocking */ }
      }
      navigate(`/meeting/${meetingId}`);
    } catch (err) {
      setErrorMsg(err.message || "Something went wrong generating the summary. Please try again.");
    }
  }

  // ── Summarizing overlay ────────────────────────────────────────────────────
  if (isSummarizing) {
    return (
      <div className="summarizing-overlay">
        <div className="summarizing-card">
          <div className="summarizing-spinner" />
          <h2 className="summarizing-title">Generating AI Summary…</h2>
          <p className="summarizing-sub">Transcribing audio · Extracting insights · Saving to dashboard</p>
          <p className="summarizing-sub" style={{ opacity: 0.5, fontSize: "0.75rem", marginTop: 6 }}>
            This usually takes 10–30 seconds
          </p>
        </div>
      </div>
    );
  }

  // ── Main room UI ───────────────────────────────────────────────────────────
  return (
    <div className="room-page">
      {/* ── Topbar ─────────────────────────────────────────────────────────── */}
      <div className="room-topbar">
        <div style={{ width: 32, height: 32, borderRadius: 8, background: "#2D8CFF", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <SvgIcon d={ICONS.video} size={16} />
        </div>
        <span className="room-title">MeetAI Room</span>
        <span className="room-id-badge">{roomId}</span>

        {/* Connection status pill */}
        <span className="room-status-pill" style={{ background: `${statusInfo.color}22`, color: statusInfo.color, borderColor: `${statusInfo.color}44` }}>
          <span className="status-dot" style={{ background: statusInfo.color }} />
          {statusInfo.label}
        </span>

        {/* Meeting timer — appears once connected */}
        {status === "connected" && (
          <span className="meeting-timer-badge">
            <SvgIcon d={ICONS.clock} size={13} />
            {formatTimer(meetingTimer)}
          </span>
        )}

        {/* Recording indicator */}
        {isRecording && (
          <span className="recording-badge">
            <span className="rec-dot" /> REC
          </span>
        )}

        {/* Participant count button — toggles participant panel on mobile */}
        <button
          className="room-participants-btn"
          onClick={() => setShowParticipants((p) => !p)}
          title="Toggle participant list"
        >
          <SvgIcon d={ICONS.users} size={15} />
          <span>{participants.length || 1}</span>
        </button>
      </div>

      <div className="room-layout">
        {/* ── Main video area ──────────────────────────────────────────────── */}
        <div className="room-main">

          {/* Error banner */}
          {(errorMsg || summaryError) && (
            <div className="room-error-banner" style={{ margin: "8px 12px 0" }}>
              ⚠️ {errorMsg || summaryError}
              <button className="room-error-dismiss" onClick={() => setErrorMsg(null)}>✕</button>
            </div>
          )}

          {/* Camera / Microphone permission blocked banner */}
          {status === "error" && (
            <div style={{ margin: "8px 12px 0", background: "rgba(239, 68, 68, 0.15)", color: "#EF4444", border: "1px solid rgba(239, 68, 68, 0.3)", padding: "10px 14px", borderRadius: "8px", fontSize: "0.85rem" }}>
              🔒 <strong>Camera / Microphone Access Blocked:</strong> Please click the camera/lock icon in your browser address bar (top left), set Camera and Microphone to <strong>"Allow"</strong>, and refresh the page.
            </div>
          )}

          {/* ── Video grid ───────────────────────────────────────────────── */}
          <div className="video-grid">
            {/* Local video tile */}
            <div className="video-tile">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className={`video-el${!cameraOn ? " video-off" : ""}`}
              />
              {!cameraOn && (
                <div className="video-placeholder">
                  <div className="video-placeholder-avatar" style={{ background: "#2D8CFF" }}>
                    {participantName.charAt(0).toUpperCase()}
                  </div>
                  <span className="video-placeholder-label">Camera is off</span>
                </div>
              )}
              <div className="video-label">
                {participantName}
                {isMuted && <span className="muted-badge">🔇</span>}
                {isSharing && <span className="sharing-badge">🖥 Sharing</span>}
              </div>
            </div>

            {/* Remote video tile */}
            <div className="video-tile">
              <video ref={remoteVideoRef} autoPlay playsInline className="video-el" />
              {status !== "connected" && (
                <div className="video-placeholder">
                  <div className="video-placeholder-avatar">
                    {status === "waiting" ? "⏳" : "👤"}
                  </div>
                  <span className="video-placeholder-label">
                    {status === "waiting" ? "Waiting for peer…" : "No one here yet"}
                  </span>
                </div>
              )}
              {/* Show peer name from the socket event */}
              <div className="video-label">{peerName}</div>
              <ReactionsBar onReact={sendReaction} reactions={reactions} />
            </div>
          </div>

          {/* ── Join link — always visible ───────────────────────────────── */}
          <div className="join-link-bar">
            <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0, flex: 1 }}>
              <SvgIcon d={ICONS.copy} size={13} />
              <span className="join-link-url">{joinLink}</span>
            </div>
            <button className="join-link-copy-btn" onClick={handleCopyLink}>
              <SvgIcon d={linkCopied ? ICONS.check : ICONS.copy} size={12} />
              {linkCopied ? "Copied!" : "Copy link"}
            </button>
          </div>

          {/* ── Controls bar (Zoom-style) ────────────────────────────────── */}
          <div className="room-controls" style={{ marginTop: "auto" }}>
            <button
              className={`ctrl-btn${isMuted ? " ctrl-btn-danger" : ""}`}
              onClick={toggleMute}
              disabled={status === "idle"}
              title={isMuted ? "Unmute microphone" : "Mute microphone"}
            >
              <SvgIcon d={isMuted ? ICONS.micOff : ICONS.mic} />
              <span>{isMuted ? "Unmute" : "Mute"}</span>
            </button>

            <button
              className={`ctrl-btn${!cameraOn ? " ctrl-btn-danger" : ""}`}
              onClick={toggleCamera}
              disabled={status === "idle"}
              title={cameraOn ? "Turn off camera" : "Turn on camera"}
            >
              <SvgIcon d={cameraOn ? ICONS.camera : ICONS.cameraOff} />
              <span>{cameraOn ? "Video" : "No Video"}</span>
            </button>

            <button
              className={`ctrl-btn${isSharing ? " ctrl-btn-active" : ""}`}
              onClick={toggleScreenShare}
              disabled={status === "idle" || status === "disconnected"}
              title={isSharing ? "Stop screen sharing" : "Share your screen"}
            >
              <SvgIcon d={ICONS.monitor} />
              <span>{isSharing ? "Stop" : "Share"}</span>
            </button>

            <div className="ctrl-separator" />

            <button
              className="ctrl-btn ctrl-btn-end"
              onClick={handleEndMeeting}
              disabled={status === "idle" || status === "error" || isSummarizing}
              title="End meeting and generate AI summary"
            >
              <SvgIcon d={ICONS.brain} />
              <span>End & AI</span>
            </button>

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
        </div>

        {/* ── Right sidebar: Participant panel + Chat ──────────────────────── */}
        <div className="room-sidebar">
          {/* Participant panel — always visible on desktop, togglable on mobile */}
          <ParticipantPanel
            participants={participants}
            localName={participantName}
            isConnected={status === "connected"}
          />

          {/* Chat panel */}
          <ChatPanel messages={messages} onSend={sendMessage} />
        </div>
      </div>
    </div>
  );
}
