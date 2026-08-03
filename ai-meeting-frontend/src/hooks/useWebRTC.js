// ──────────────────────────────────────────────────────────────────────────────
// src/hooks/useWebRTC.js
//
// Custom hook owning ALL WebRTC + Socket.io logic.
//
// Phase 1 : video support
// Phase 2 : screen sharing (track replacement)
// Phase 3 : room-scoped chat via Socket.io
// Phase 4 : emoji reactions via Socket.io
// Phase 5 : audio recording + AI summary (meeting-end flow)
// Phase 6 : participant names, dynamic roster, meeting timer, TURN support,
//           mobile-adaptive getUserMedia, reconnecting state
// ──────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState, useCallback } from "react";
import { io } from "socket.io-client";
import { useMediaRecorder } from "./useMediaRecorder";
import { uploadRoomAudio } from "../api/roomApi";

// ── Config ─────────────────────────────────────────────────────────────────────
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

/**
 * Build the ICE server list.
 * Includes Google STUN servers always.
 * Adds a TURN relay server if VITE_TURN_URL / VITE_TURN_USER / VITE_TURN_PASS
 * are set in the frontend .env — required for connections across symmetric NAT
 * (e.g. mobile hotspot, corporate firewall).
 */
function buildIceServers() {
    const servers = [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
        { urls: "stun:stun2.l.google.com:19302" },
    ];

    const turnUrl = import.meta.env.VITE_TURN_URL;
    const turnUser = import.meta.env.VITE_TURN_USER;
    const turnPass = import.meta.env.VITE_TURN_PASS;

    if (turnUrl && turnUser && turnPass) {
        servers.push({
            urls: turnUrl,
            username: turnUser,
            credential: turnPass,
        });
        console.log("[WebRTC] TURN server configured:", turnUrl);
    } else {
        console.log("[WebRTC] No TURN server configured — STUN only. Set VITE_TURN_URL, VITE_TURN_USER, VITE_TURN_PASS for NAT traversal on mobile.");
    }

    return { iceServers: servers };
}

/**
 * Detect mobile browsers to use adaptive camera constraints.
 * On mobile: prefer front camera + lower resolution to avoid buffer stalls.
 * On desktop: use higher ideal resolution for better video quality.
 */
function buildMediaConstraints() {
    const isMobile = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i
        .test(navigator.userAgent);

    return {
        audio: true,
        video: isMobile
            ? {
                facingMode: "user",          // front camera on phones
                width: { ideal: 640 },
                height: { ideal: 360 },
                frameRate: { ideal: 24 },
            }
            : {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                frameRate: { ideal: 30 },
            },
    };
}

// ──────────────────────────────────────────────────────────────────────────────
/**
 * @param {string} roomId         - Socket.io room identifier from the URL
 * @param {string} participantName - Display name the local user entered on the join page
 */
export function useWebRTC(roomId, participantName = "You") {
    // ── Refs (stable across renders, no re-render on write) ───────────────────
    const socketRef = useRef(null);
    const pcRef = useRef(null);
    const localStream = useRef(null);
    const remoteStream = useRef(null);   // Phase 5: expose so recorder can tap it
    const screenStream = useRef(null);
    const localVideoRef = useRef(null);
    const remoteVideoRef = useRef(null);
    const iceCandidateQueue = useRef([]);    // queue candidates until remoteDescription is set
    const timerRef = useRef(null);   // Phase 6: interval handle for meeting timer

    // ── State ─────────────────────────────────────────────────────────────────
    const [status, setStatus] = useState("idle");
    const [isMuted, setIsMuted] = useState(false);
    const [cameraOn, setCameraOn] = useState(true);
    const [isSharing, setIsSharing] = useState(false);
    const [messages, setMessages] = useState([]);
    const [reactions, setReactions] = useState([]);

    // Phase 6: participant name of the remote peer + dynamic roster + timer
    const [peerName, setPeerName] = useState("Peer");
    const [participants, setParticipants] = useState([]); // [{ id, name }]
    const [meetingTimer, setMeetingTimer] = useState(0);  // elapsed seconds

    // Phase 5: meeting-end state
    const [isSummarizing, setIsSummarizing] = useState(false);
    const [summaryError, setSummaryError] = useState(null);

    // ── Phase 5: recorder hook ────────────────────────────────────────────────
    const { startRecording, stopRecording, getDuration, isRecording } =
        useMediaRecorder();

    // ── Helper: display name used in chat sender field ───────────────────────
    const myName = useRef(participantName || "Me");
    // Keep in sync if prop changes (rare but safe)
    useEffect(() => { myName.current = participantName || "Me"; }, [participantName]);

    // ── Helper: participant email from sessionStorage ──────────────────────────
    const myEmail = useRef(() => {
        try { return JSON.parse(sessionStorage.getItem("meetai_participant"))?.email || ""; } catch { return ""; }
    });

    // ── Helper: reaction bubble ────────────────────────────────────────────────
    const addReaction = useCallback((emoji) => {
        const id = Date.now() + Math.random();
        setReactions((prev) => [...prev, { id, emoji }]);
        setTimeout(() => {
            setReactions((prev) => prev.filter((r) => r.id !== id));
        }, 2000);
    }, []);

    // ── Helper: create RTCPeerConnection ──────────────────────────────────────
    const createPeerConnection = useCallback(() => {
        const pc = new RTCPeerConnection(buildIceServers());

        // Add all local tracks to the peer connection if present
        if (localStream.current && localStream.current.getTracks) {
            localStream.current.getTracks().forEach((track) => {
                pc.addTrack(track, localStream.current);
            });
        }

        // Send ICE candidates to the other peer via signaling server
        pc.onicecandidate = (event) => {
            if (event.candidate) {
                socketRef.current.emit("ice-candidate", {
                    roomId,
                    candidate: event.candidate,
                });
            }
        };

        // Phase 6: track ICE connection state changes for reconnecting indicator
        pc.oniceconnectionstatechange = () => {
            const s = pc.iceConnectionState;
            console.log(`[WebRTC] ICE state: ${s}`);
            if (s === "disconnected" || s === "failed") {
                setStatus("disconnected");
            } else if (s === "checking" || s === "new") {
                setStatus("connecting");
            }
        };

        // Handle incoming remote tracks (Phase 1 + Phase 5)
        pc.ontrack = (event) => {
            console.log("[WebRTC] remote track received:", event.track.kind);
            if (event.streams[0]) {
                remoteStream.current = event.streams[0];
                if (remoteVideoRef.current) {
                    remoteVideoRef.current.srcObject = event.streams[0];
                    remoteVideoRef.current.play().catch((e) =>
                        console.warn("[WebRTC] remote video play() blocked:", e)
                    );
                }
            }
            setStatus("connected");
        };

        return pc;
    }, [roomId]);

    // ── Phase 5: auto-start recording when media is available ──────────────────
    useEffect(() => {
        const hasAudio = localStream.current && localStream.current.getAudioTracks().length > 0;
        if (status !== "idle" && status !== "error" && hasAudio && !isRecording) {
            const timer = setTimeout(() => {
                startRecording(localStream.current, remoteStream.current);
            }, 500);
            return () => clearTimeout(timer);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [status, isRecording]);

    // ── Phase 6: meeting timer — counts up from 0 when connected ──────────────
    useEffect(() => {
        if (status === "connected") {
            // Reset and start the interval
            setMeetingTimer(0);
            timerRef.current = setInterval(() => {
                setMeetingTimer((prev) => prev + 1);
            }, 1000);
        } else {
            // Stop the timer when disconnected / idle
            if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [status]);

    // ── Main effect: socket + WebRTC init ─────────────────────────────────────
    useEffect(() => {
        if (!roomId) return;

        let cancelled = false;

        // Request camera + microphone with progressive fallbacks
        const initMedia = async () => {
            try {
                let stream;
                try {
                    stream = await navigator.mediaDevices.getUserMedia(buildMediaConstraints());
                } catch (constrErr) {
                    console.warn("[WebRTC] Preferred constraints failed, trying basic audio+video:", constrErr);
                    stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
                }
                if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
                localStream.current = stream;
                setCameraOn(true);
                setIsMuted(false);

                if (localVideoRef.current) {
                    localVideoRef.current.srcObject = stream;
                }
                console.log("[WebRTC] camera + microphone access granted");
            } catch (err) {
                console.warn("[WebRTC] full media access failed, trying audio-only fallback:", err);
                try {
                    const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
                    if (cancelled) { audioStream.getTracks().forEach((t) => t.stop()); return; }
                    localStream.current = audioStream;
                    setCameraOn(false);
                    setIsMuted(false);
                    console.log("[WebRTC] audio-only fallback granted");
                } catch (audioErr) {
                    console.error("[WebRTC] Real camera/microphone access denied or unavailable:", audioErr);
                    localStream.current = new MediaStream();
                    setCameraOn(false);
                    setIsMuted(true);
                    setStatus("error");
                }
            }
        };

        const mediaPromise = initMedia();

        // Always initialize Socket.io so peer-to-peer signaling, chat, roster & screen sharing work
        const socket = io(SOCKET_URL, { transports: ["websocket", "polling"] });
        socketRef.current = socket;

        socket.on("connect", () => {
            console.log(`[Socket] connected as ${socket.id}`);

            // Retrieve email from sessionStorage (stored during join flow)
            let email = "";
            try {
                email = JSON.parse(sessionStorage.getItem("meetai_participant"))?.email || "";
            } catch { /* ignore */ }

            // Join the room with display name + email so server can build the roster
            socket.emit("join-room", {
                roomId,
                userId: socket.id,
                name: participantName,
                email,
            });
            setStatus("waiting");
        });

        // Helper: flush queued ICE candidates after remoteDescription is set
        const flushIceCandidates = async () => {
            for (const c of iceCandidateQueue.current) {
                try {
                    await pcRef.current.addIceCandidate(new RTCIceCandidate(c));
                } catch (err) {
                    console.warn("[WebRTC] addIceCandidate (queued) error:", err);
                }
            }
            iceCandidateQueue.current = [];
        };

        // ── user-joined: a new peer entered — we are the offerer ───────────────
        // Phase 6: includes { userId, name } so we know who the peer is
        socket.on("user-joined", async ({ name }) => {
            console.log(`[Socket] peer joined — name: "${name}", creating offer`);
            if (name) setPeerName(name);

            await mediaPromise; // Ensure local tracks exist before creating WebRTC offer

            iceCandidateQueue.current = [];
            const pc = createPeerConnection();
            pcRef.current = pc;

            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            socket.emit("offer", { roomId, offer });
            console.log("[WebRTC] offer sent");
        });

        // ── offer: we are the answerer ─────────────────────────────────────────
        socket.on("offer", async ({ offer }) => {
            console.log("[WebRTC] offer received — creating answer");

            await mediaPromise; // Ensure local tracks exist before creating WebRTC answer

            iceCandidateQueue.current = [];
            const pc = createPeerConnection();
            pcRef.current = pc;

            await pc.setRemoteDescription(new RTCSessionDescription(offer));
            await flushIceCandidates();
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit("answer", { roomId, answer });
            console.log("[WebRTC] answer sent");
        });

        socket.on("answer", async ({ answer }) => {
            console.log("[WebRTC] answer received");
            await pcRef.current.setRemoteDescription(
                new RTCSessionDescription(answer)
            );
            await flushIceCandidates();
        });

        socket.on("ice-candidate", async ({ candidate }) => {
            if (!candidate) return;
            if (!pcRef.current || !pcRef.current.remoteDescription) {
                iceCandidateQueue.current.push(candidate);
                return;
            }
            try {
                await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
            } catch (err) {
                console.warn("[WebRTC] addIceCandidate error:", err);
            }
        });

        socket.on("user-disconnected", () => {
            console.log("[Socket] peer disconnected");
            setStatus("disconnected");
            setPeerName("Peer"); // reset name on disconnect
            if (pcRef.current) {
                pcRef.current.close();
                pcRef.current = null;
            }
            if (remoteVideoRef.current) {
                remoteVideoRef.current.srcObject = null;
            }
        });

        // ── Phase 6: participant-list — full roster from server ────────────────
        // Sent on every join and disconnect so the panel stays in sync.
        socket.on("participant-list", ({ participants: list }) => {
            console.log("[Socket] participant-list:", list.map((p) => p.name).join(", "));
            setParticipants(list);
        });

        // ── Phase 3: chat ──────────────────────────────────────────────────────
        socket.on("chat-message", ({ sender, text, timestamp }) => {
            setMessages((prev) => [
                ...prev,
                { id: Date.now(), sender, text, timestamp, isLocal: false },
            ]);
        });

        // ── Phase 4: reactions ─────────────────────────────────────────────────
        socket.on("reaction", ({ emoji }) => {
            addReaction(emoji);
        });

        return () => {
        cancelled = true;
        localStream.current?.getTracks().forEach((t) => t.stop());
        screenStream.current?.getTracks().forEach((t) => t.stop());
        pcRef.current?.close();
        socketRef.current?.disconnect();
        if (timerRef.current) clearInterval(timerRef.current);
    };
}, [roomId, createPeerConnection, addReaction, participantName]);

// ── Mute / Unmute ──────────────────────────────────────────────────────────
const toggleMute = useCallback(() => {
    if (!localStream.current) return;
    const audioTrack = localStream.current.getAudioTracks()[0];
    if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
    }
}, []);

// ── Phase 1: Camera On / Off ───────────────────────────────────────────────
const toggleCamera = useCallback(() => {
    if (!localStream.current) return;
    const videoTrack = localStream.current.getVideoTracks()[0];
    if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setCameraOn(videoTrack.enabled);
    }
}, []);

// ── Phase 2: Screen Share ──────────────────────────────────────────────────
const toggleScreenShare = useCallback(async () => {
    if (!isSharing) {
        try {
            const screen = await navigator.mediaDevices.getDisplayMedia({ video: true });
            screenStream.current = screen;
            const screenTrack = screen.getVideoTracks()[0];

            if (pcRef.current) {
                const sender = pcRef.current
                    .getSenders()
                    .find((s) => s.track?.kind === "video");
                if (sender) {
                    await sender.replaceTrack(screenTrack);
                } else {
                    pcRef.current.addTrack(screenTrack, screenStream.current);
                }
            }

            if (localVideoRef.current) {
                const audioTracks = localStream.current && localStream.current.getAudioTracks ? localStream.current.getAudioTracks() : [];
                const combined = new MediaStream([
                    screenTrack,
                    ...audioTracks,
                ]);
                localVideoRef.current.srcObject = combined;
            }

            screenTrack.onended = () => stopSharing();

            setIsSharing(true);
            console.log("[WebRTC] screen sharing started");
        } catch (err) {
            console.warn("[WebRTC] screen share denied or cancelled:", err);
        }
    } else {
        stopSharing();
    }
}, [isSharing]);

const stopSharing = useCallback(() => {
    const cameraTrack = localStream.current?.getVideoTracks()[0];
    if (cameraTrack && pcRef.current) {
        const sender = pcRef.current
            .getSenders()
            .find((s) => s.track?.kind === "video");
        if (sender) sender.replaceTrack(cameraTrack);
    }
    if (localVideoRef.current) {
        localVideoRef.current.srcObject = localStream.current;
    }
    screenStream.current?.getTracks().forEach((t) => t.stop());
    screenStream.current = null;
    setIsSharing(false);
    console.log("[WebRTC] screen sharing stopped");
}, []);

// ── Phase 3: Chat ──────────────────────────────────────────────────────────
const sendMessage = useCallback((text) => {
    if (!text.trim() || !socketRef.current) return;
    const msg = {
        sender: myName.current,
        text: text.trim(),
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    socketRef.current.emit("chat-message", { roomId, message: msg });
    setMessages((prev) => [
        ...prev,
        { id: Date.now(), ...msg, isLocal: true },
    ]);
}, [roomId]);

// ── Phase 4: Reactions ─────────────────────────────────────────────────────
const sendReaction = useCallback((emoji) => {
    addReaction(emoji);
    socketRef.current?.emit("reaction", { roomId, emoji });
}, [roomId, addReaction]);

// ── Phase 5: Leave (quick exit without summary) ────────────────────────────
const leaveRoom = useCallback(() => {
    localStream.current?.getTracks().forEach((t) => t.stop());
    screenStream.current?.getTracks().forEach((t) => t.stop());
    pcRef.current?.close();
    socketRef.current?.disconnect();
    if (timerRef.current) clearInterval(timerRef.current);
    setStatus("idle");
}, []);

// ── Phase 5: End Meeting (stop recording → upload → get meetingId) ─────────
//
//  Flow:
//   1. getDuration() → capture recording length before stopping
//   2. stopRecording() → MediaRecorder.stop() → returns Blob
//   3. leaveRoom() → tear down call (media + socket)
//   4. uploadRoomAudio() → POST /api/room/end → Whisper transcription + Groq summary
//   5. Returns meetingId so MeetingRoom navigates to the details page
//
const endMeeting = useCallback(async () => {
    setSummaryError(null);
    setIsSummarizing(true);

    try {
        const duration = getDuration();
        const audioBlob = await stopRecording();

        if (!audioBlob || audioBlob.size === 0) {
            throw new Error("Recording produced an empty audio file. Is your microphone working?");
        }

        console.log(`[useWebRTC] endMeeting — blob: ${audioBlob.size} bytes, duration: ${duration}s`);

        leaveRoom();

        const { meetingId } = await uploadRoomAudio(audioBlob, roomId, duration, 2);
        console.log(`[useWebRTC] summary saved as meeting ${meetingId}`);

        return meetingId;
    } catch (err) {
        console.error("[useWebRTC] endMeeting failed:", err);
        setSummaryError(err.message || "Failed to generate meeting summary.");
        setIsSummarizing(false);
        throw err;
    }
}, [roomId, getDuration, stopRecording, leaveRoom]);

// ── Public API ─────────────────────────────────────────────────────────────
return {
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
    myName,

    // Phase 4 – reactions
    reactions,
    sendReaction,

    // Phase 5 – meeting end
    isRecording,
    isSummarizing,
    summaryError,
    endMeeting,

    // Phase 6 – participant names, roster, timer
    peerName,
    participants,
    meetingTimer,

    // Shared
    status,
    isMuted,
    toggleMute,
    leaveRoom,
};
}
