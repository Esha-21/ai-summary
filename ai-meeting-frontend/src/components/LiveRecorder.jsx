import { useState, useRef, useEffect } from "react";
import api from "../api/axios";

/* ── tiny SVG icon ── */
const Icon = ({ path, size = 18 }) => (
    <svg width={size} height={size} fill="none" viewBox="0 0 24 24"
        stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
);

const ICONS = {
    mic: "M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3zM19 10a7 7 0 01-14 0M12 19v4m-4 0h8",
    stop: "M5.25 7.5A2.25 2.25 0 017.5 5.25h9a2.25 2.25 0 012.25 2.25v9a2.25 2.25 0 01-2.25 2.25h-9a2.25 2.25 0 01-2.25-2.25v-9z",
    spin: "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15",
    check: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
};

/* ── format seconds as MM:SS ── */
const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/**
 * LiveRecorder
 * Props:
 *   onTranscript(text) — called when transcription succeeds
 */
const LiveRecorder = ({ onTranscript }) => {
    const [status, setStatus] = useState("idle"); // idle | recording | transcribing | done | error
    const [seconds, setSeconds] = useState(0);
    const [errorMsg, setErrorMsg] = useState("");

    const mediaRecorderRef = useRef(null);
    const chunksRef = useRef([]);
    const timerRef = useRef(null);

    /* Clean up timer on unmount */
    useEffect(() => () => clearInterval(timerRef.current), []);

    const startRecording = async () => {
        setErrorMsg("");
        setSeconds(0);
        chunksRef.current = [];

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true,video:true  });
            const recorder = new MediaRecorder(stream, { mimeType: getSupportedMime() });

            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunksRef.current.push(e.data);
            };

            recorder.onstop = () => {
                stream.getTracks().forEach((t) => t.stop());
                sendAudio();
            };

            recorder.start(250); // collect chunks every 250 ms
            mediaRecorderRef.current = recorder;

            setStatus("recording");
            timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
        } catch (err) {
            setStatus("error");
            setErrorMsg("Microphone access denied. Please allow mic permission and try again.");
        }
    };

    const stopRecording = () => {
        clearInterval(timerRef.current);
        if (mediaRecorderRef.current?.state !== "inactive") {
            mediaRecorderRef.current.stop();
        }
        setStatus("transcribing");
    };

    const sendAudio = async () => {
        const mime = getSupportedMime();
        const ext = mime.includes("ogg") ? ".ogg" : mime.includes("mp4") ? ".mp4" : ".webm";
        const blob = new Blob(chunksRef.current, { type: mime });

        const formData = new FormData();
        formData.append("audio", blob, `recording${ext}`);

        try {
            const res = await api.post("/audio/transcribe", formData, {
                headers: { "Content-Type": "multipart/form-data" },
                timeout: 60000,
            });
            setStatus("done");
            onTranscript(res.data.transcript);
        } catch (err) {
            console.error("Transcription error:", err);
            setStatus("error");
            setErrorMsg(err.response?.data?.message || "Transcription failed. Please try again.");
        }
    };

    /* Pick best supported MIME */
    const getSupportedMime = () => {
        const types = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
        return types.find((t) => MediaRecorder.isTypeSupported(t)) || "audio/webm";
    };

    /* ── Styles ── */
    const isRecording = status === "recording";
    const isTranscribing = status === "transcribing";
    const isDone = status === "done";
    const isError = status === "error";

    return (
        <div style={{
            background: "rgba(255,255,255,0.03)",
            border: `1px solid ${isRecording ? "rgba(239,68,68,0.4)" : "var(--border-subtle)"}`,
            borderRadius: 14,
            padding: "20px 22px",
            transition: "border-color 0.3s",
        }}>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                <div style={{
                    width: 32, height: 32, borderRadius: 9, flexShrink: 0,
                    background: isRecording
                        ? "rgba(239,68,68,0.18)"
                        : "linear-gradient(135deg,rgba(79,142,247,0.18),rgba(155,89,245,0.18))",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    transition: "background 0.3s",
                }}>
                    {isRecording
                        ? <span style={{ fontSize: "1rem" }}>🔴</span>
                        : <Icon path={ICONS.mic} size={15} />}
                </div>
                <div>
                    <p style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--text-primary)" }}>
                        Live Audio Recording
                    </p>
                    <p style={{ fontSize: "0.73rem", color: "var(--text-secondary)", marginTop: 1 }}>
                        {isIdle(status) && "Speak your meeting — AI will transcribe it automatically"}
                        {isRecording && <span style={{ color: "#ef4444" }}>Recording… {fmt(seconds)}</span>}
                        {isTranscribing && <span style={{ color: "#4f8ef7" }}>Transcribing with Whisper AI…</span>}
                        {isDone && <span style={{ color: "#22d3a5" }}>✓ Transcript ready — see below</span>}
                        {isError && <span style={{ color: "#ef4444" }}>{errorMsg}</span>}
                    </p>
                </div>
            </div>

            {/* Waveform pulse while recording */}
            {isRecording && (
                <div style={{ display: "flex", alignItems: "center", gap: 3, marginBottom: 14, height: 28 }}>
                    {[...Array(18)].map((_, i) => (
                        <div key={i} style={{
                            width: 3, borderRadius: 3,
                            background: "linear-gradient(to top,#ef4444,#f97316)",
                            height: `${Math.random() * 20 + 6}px`,
                            animation: `waveBar 0.${(i % 4) + 4}s ease-in-out infinite alternate`,
                            animationDelay: `${i * 0.05}s`,
                        }} />
                    ))}
                    <style>{`
            @keyframes waveBar {
              from { transform: scaleY(0.4); opacity: 0.6; }
              to   { transform: scaleY(1);   opacity: 1; }
            }
          `}</style>
                </div>
            )}

            {/* Spinner while transcribing */}
            {isTranscribing && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4f8ef7" strokeWidth={2}
                        style={{ animation: "spin-slow 1s linear infinite" }}>
                        <path strokeLinecap="round" strokeLinejoin="round" d={ICONS.spin} />
                    </svg>
                    <span style={{ fontSize: "0.8rem", color: "#4f8ef7" }}>
                        Sending audio to Groq Whisper…
                    </span>
                </div>
            )}

            {/* Success state */}
            {isDone && (
                <div style={{
                    display: "flex", alignItems: "center", gap: 8, marginBottom: 14,
                    background: "rgba(34,211,165,0.08)", border: "1px solid rgba(34,211,165,0.2)",
                    borderRadius: 8, padding: "8px 12px",
                }}>
                    <Icon path={ICONS.check} size={14} />
                    <span style={{ fontSize: "0.8rem", color: "#22d3a5", fontWeight: 600 }}>
                        Transcript filled in below — review & submit
                    </span>
                </div>
            )}

            {/* Buttons */}
            <div style={{ display: "flex", gap: 10 }}>
                {/* Start */}
                <button
                    type="button"
                    onClick={startRecording}
                    disabled={isRecording || isTranscribing}
                    style={{
                        display: "flex", alignItems: "center", gap: 7,
                        padding: "9px 18px", borderRadius: 10, border: "none", cursor: "pointer",
                        fontWeight: 600, fontSize: "0.84rem", transition: "all 0.2s",
                        background: isRecording || isTranscribing
                            ? "rgba(255,255,255,0.06)"
                            : "linear-gradient(135deg,#4f8ef7,#9b59f5)",
                        color: isRecording || isTranscribing ? "var(--text-secondary)" : "white",
                    }}
                >
                    <Icon path={ICONS.mic} size={14} />
                    {isDone || isError ? "Re-record" : "Start Recording"}
                </button>

                {/* Stop */}
                {isRecording && (
                    <button
                        type="button"
                        onClick={stopRecording}
                        style={{
                            display: "flex", alignItems: "center", gap: 7,
                            padding: "9px 18px", borderRadius: 10, border: "none", cursor: "pointer",
                            fontWeight: 600, fontSize: "0.84rem",
                            background: "rgba(239,68,68,0.15)",
                            color: "#ef4444",
                        }}
                    >
                        <Icon path={ICONS.stop} size={14} />
                        Stop &amp; Transcribe
                    </button>
                )}
            </div>
        </div>
    );
};

const isIdle = (s) => s === "idle" || s === "done" || s === "error";

export default LiveRecorder;
