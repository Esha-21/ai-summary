// ──────────────────────────────────────────────────────────────────────────────
// src/pages/JoinMeeting.jsx
//
// Pre-meeting lobby: camera preview, enter name/email, join the room.
// Also shows a copy-link button for sharing the invite URL.
// ──────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import { startScheduledMeeting } from "../api/roomApi";

const Icon = ({ path, size = 16 }) => (
  <svg width={size} height={size} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d={path} />
  </svg>
);

const PATHS = {
  video: "M15 10l4.553-2.069A1 1 0 0121 8.82v6.362a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z",
  user: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
  mail: "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
  camera: "M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z M15 13a3 3 0 11-6 0 3 3 0 016 0z",
  mic: "M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z",
  copy: "M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3",
  check: "M5 13l4 4L19 7",
  clock: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
  users: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
  back: "M10 19l-7-7m0 0l7-7m-7 7h18",
};

const JoinMeeting = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();

  // Pre-fill from localStorage if the user has joined before
  const [name, setName] = useState(() => {
    try { return JSON.parse(localStorage.getItem("meetai_user"))?.name || ""; } catch { return ""; }
  });
  const [email, setEmail] = useState(() => {
    try { return JSON.parse(localStorage.getItem("meetai_user"))?.email || ""; } catch { return ""; }
  });

  const [camOn, setCamOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [meeting, setMeeting] = useState(null);
  const [copied, setCopied] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const joinLink = `${window.location.origin}/join/${roomId}`;

  // Camera preview — use facingMode "user" for mobile front camera
  useEffect(() => {
    let active = true;
    navigator.mediaDevices?.getUserMedia({
      video: { facingMode: "user" },
      audio: false,
    })
      .then((stream) => {
        if (!active) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => setCamOn(false));

    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Fetch the scheduled meeting record for this room (if any)
  useEffect(() => {
    api.get("/schedule").then((r) => {
      const m = r.data.find((m) => m.roomId === roomId);
      if (m) setMeeting(m);
    }).catch(() => { });
  }, [roomId]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(joinLink).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const toggleCam = () => {
    if (streamRef.current) {
      streamRef.current.getVideoTracks().forEach((t) => { t.enabled = !t.enabled; });
      setCamOn((p) => !p);
    }
  };

  // Fixed: was named "soin" (typo) in original code
  const handleJoin = async (e) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Please enter your name");
    if (!email.trim()) return setError("Please enter your email");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter a valid email address");

    setLoading(true);

    try {
      await api.post("/room/join", { roomId, name: name.trim(), email: email.trim() });
    } catch { /* non-blocking */ }

    // Mark scheduled meeting as ongoing
    if (meeting?._id) {
      try { await startScheduledMeeting(meeting._id); } catch { /* non-blocking */ }
    }

    // Persist both to sessionStorage (for the meeting room) and localStorage (for pre-fill next visit)
    const participant = { name: name.trim(), email: email.trim() };
    sessionStorage.setItem("meetai_participant", JSON.stringify(participant));
    localStorage.setItem("meetai_user", JSON.stringify(participant));

    // Stop the preview stream before navigating (avoids browser warning)
    streamRef.current?.getTracks().forEach((t) => t.stop());

    navigate(`/room/${roomId}`, {
      state: { participantName: name.trim(), participantEmail: email.trim() },
    });
  };

  const formatDate = (d) =>
    new Date(d).toLocaleString("en-US", {
      weekday: "short", month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit",
    });

  return (
    <div className="join-layout">
      {/* Brand top-left */}
      <div style={{ position: "absolute", top: 24, left: 28, display: "flex", alignItems: "center", gap: 9 }}>
        <div style={{ width: 32, height: 32, borderRadius: 9, background: "#2D8CFF", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon path={PATHS.video} size={15} />
        </div>
        <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: "1rem", color: "white" }}>
          MeetAI
        </span>
      </div>

      <div className="join-card">
        {/* Header */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon path={PATHS.video} size={22} />
              </div>
              <div>
                <h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.15rem", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.02em" }}>
                  {meeting ? meeting.title : "Join Meeting"}
                </h1>
                <p style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: 3, display: "flex", alignItems: "center", gap: 4 }}>
                  {meeting ? (
                    <><Icon path={PATHS.clock} size={11} />{formatDate(meeting.scheduledAt)}</>
                  ) : (
                    <>Room: <span style={{ fontFamily: "monospace", color: "var(--text-primary)", fontWeight: 600 }}>{roomId}</span></>
                  )}
                </p>
              </div>
            </div>
            <Link to="/" style={{ color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 4, fontSize: "0.78rem", textDecoration: "none", flexShrink: 0, marginTop: 4 }}>
              <Icon path={PATHS.back} size={12} /> Back
            </Link>
          </div>

          {meeting?.invitedEmails?.length > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 12, padding: "8px 12px", background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8 }}>
              <Icon path={PATHS.users} size={13} />
              <span style={{ fontSize: "0.78rem", color: "#1D4ED8", fontWeight: 500 }}>
                {meeting.invitedEmails.length} participant{meeting.invitedEmails.length > 1 ? "s" : ""} invited
              </span>
            </div>
          )}
        </div>

        {/* Camera preview */}
        <div className="join-video-preview">
          {camOn ? (
            <video ref={videoRef} autoPlay playsInline muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
              <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#374151", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontSize: "1.5rem", fontWeight: 700, color: "white" }}>
                  {name ? name.charAt(0).toUpperCase() : "?"}
                </span>
              </div>
              <span style={{ fontSize: "0.8rem", color: "#9CA3AF" }}>Camera is off</span>
            </div>
          )}

          {/* Camera/mic toggle overlay */}
          <div style={{ position: "absolute", bottom: 12, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 8 }}>
            {[
              { on: camOn, toggle: toggleCam, icon: PATHS.camera, label: "camera" },
              { on: micOn, toggle: () => setMicOn((p) => !p), icon: PATHS.mic, label: "mic" },
            ].map(({ on, toggle, icon, label }) => (
              <button key={label} type="button" onClick={toggle}
                style={{
                  width: 40, height: 40, borderRadius: "50%", border: "none", cursor: "pointer",
                  background: on ? "rgba(255,255,255,0.2)" : "#EF4444",
                  backdropFilter: "blur(8px)", color: "white",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "background 0.15s",
                }}
                title={on ? `Turn ${label} off` : `Turn ${label} on`}
              >
                <Icon path={icon} size={16} />
              </button>
            ))}
          </div>
        </div>

        {/* Join form */}
        <form onSubmit={handleJoin} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {error && (
            <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, padding: "10px 13px", fontSize: "0.84rem", color: "#B91C1C" }}>
              {error}
            </div>
          )}

          <div>
            <label className="form-label" htmlFor="join-name">Your name</label>
            <div className="auth-input-wrapper">
              <svg className="auth-input-icon" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d={PATHS.user} />
              </svg>
              <input id="join-name" className="input-dark" type="text" placeholder="Your display name"
                value={name} onChange={(e) => setName(e.target.value)} autoFocus />
            </div>
          </div>

          <div>
            <label className="form-label" htmlFor="join-email">Email address</label>
            <div className="auth-input-wrapper">
              <svg className="auth-input-icon" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d={PATHS.mail} />
              </svg>
              <input id="join-email" className="input-dark" type="email" placeholder="you@company.com"
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={loading}
            style={{ width: "100%", padding: "12px", fontSize: "0.92rem", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 2, borderRadius: 10 }}
          >
            <Icon path={PATHS.video} size={16} />
            {loading ? "Joining…" : "Join Meeting"}
          </button>
        </form>

        {/* Share link */}
        <div style={{ marginTop: 16, padding: "12px 14px", background: "#F9FAFB", border: "1px solid var(--border)", borderRadius: 10 }}>
          <p style={{ fontSize: "0.72rem", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 7 }}>
            Share invite link
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ flex: 1, fontSize: "0.74rem", color: "var(--text-secondary)", fontFamily: "monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {joinLink}
            </span>
            <button type="button" onClick={handleCopyLink}
              style={{
                flexShrink: 0, display: "flex", alignItems: "center", gap: 5, padding: "5px 12px", borderRadius: 7,
                border: "1px solid var(--border)", background: "white",
                color: copied ? "#059669" : "var(--text-secondary)", cursor: "pointer", fontSize: "0.76rem", fontWeight: 600, transition: "all 0.15s"
              }}
            >
              <Icon path={copied ? PATHS.check : PATHS.copy} size={12} />
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        </div>

        <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", textAlign: "center", marginTop: 12 }}>
          Your name and email will be shared with meeting participants
        </p>
      </div>
    </div>
  );
};

export default JoinMeeting;
