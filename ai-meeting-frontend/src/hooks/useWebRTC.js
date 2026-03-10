// ──────────────────────────────────────────────────────────────────────────────
// src/hooks/useWebRTC.js
//
// Custom hook owning ALL WebRTC + Socket.io logic.
// Phase 1 : video support
// Phase 2 : screen sharing (track replacement)
// Phase 3 : room-scoped chat via Socket.io
// Phase 4 : emoji reactions via Socket.io
// Phase 5 : audio recording + AI summary (meeting-end flow)
// ──────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState, useCallback } from "react";
import { io } from "socket.io-client";
import { useMediaRecorder } from "./useMediaRecorder";
import { uploadRoomAudio } from "../api/roomApi";

// ── Config ─────────────────────────────────────────────────────────────────────
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

const ICE_SERVERS = {
    iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
    ],
};

// ──────────────────────────────────────────────────────────────────────────────
export function useWebRTC(roomId) {
    // ── Refs (stay stable across renders, no re-render on write) ───────────────
    const socketRef = useRef(null);
    const pcRef = useRef(null);
    const localStream = useRef(null);
    const remoteStream = useRef(null);   // Phase 5: exposed so recorder can tap it
    const screenStream = useRef(null);
    const localVideoRef = useRef(null);
    const remoteVideoRef = useRef(null);
    const iceCandidateQueue = useRef([]);  // queue candidates until remoteDescription is set

    // ── State ───────────────────────────────────────────────────────────────────
    const [status, setStatus] = useState("idle");
    const [isMuted, setIsMuted] = useState(false);
    const [cameraOn, setCameraOn] = useState(true);
    const [isSharing, setIsSharing] = useState(false);
    const [messages, setMessages] = useState([]);
    const [reactions, setReactions] = useState([]);

    // ── Phase 5: meeting-end state ──────────────────────────────────────────────
    const [isSummarizing, setIsSummarizing] = useState(false);
    const [summaryError, setSummaryError] = useState(null);

    // ── Phase 5: recorder hook ──────────────────────────────────────────────────
    const { startRecording, stopRecording, getDuration, isRecording } =
        useMediaRecorder();

    // ── Helper: display name ───────────────────────────────────────────────────
    const myName = useRef("Me");

    // ── Helper: reaction bubble ────────────────────────────────────────────────
    const addReaction = useCallback((emoji) => {
        const id = Date.now() + Math.random();
        setReactions((prev) => [...prev, { id, emoji }]);
        setTimeout(() => {
            setReactions((prev) => prev.filter((r) => r.id !== id));
        }, 2000);
    }, []);

    // ── Helper: create RTCPeerConnection ───────────────────────────────────────
    const createPeerConnection = useCallback(() => {
        const pc = new RTCPeerConnection(ICE_SERVERS);

        localStream.current.getTracks().forEach((track) => {
            pc.addTrack(track, localStream.current);
        });

        pc.onicecandidate = (event) => {
            if (event.candidate) {
                socketRef.current.emit("ice-candidate", {
                    roomId,
                    candidate: event.candidate,
                });
            }
        };

        // ── Phase 1 + Phase 5: capture remote stream ───────────────────────────
        //
        //  Phase 5 note: we save the remote MediaStream to remoteStream.current
        //  so useMediaRecorder can tap its audio tracks for the mix.
        //  We also auto-start recording here because this fires when the
        //  connection is fully established — both sides are live.
        pc.ontrack = (event) => {
            console.log("[WebRTC] remote track received:", event.track.kind);
            if (event.streams[0]) {
                remoteStream.current = event.streams[0];
                if (remoteVideoRef.current) {
                    remoteVideoRef.current.srcObject = event.streams[0];
                    // Explicitly call play() to bypass browser autoplay restrictions
                    remoteVideoRef.current.play().catch((e) =>
                        console.warn("[WebRTC] remote video play() blocked:", e)
                    );
                }
            }
            setStatus("connected");
        };

        pc.oniceconnectionstatechange = () => {
            console.log(`[WebRTC] ICE state: ${pc.iceConnectionState}`);
            if (
                pc.iceConnectionState === "disconnected" ||
                pc.iceConnectionState === "failed"
            ) {
                setStatus("disconnected");
            }
        };

        return pc;
    }, [roomId]);

    // ── Phase 5: auto-start recording once connected ───────────────────────────
    //
    //  We watch the `status` state.  When it transitions to "connected" and
    //  we are not already recording, we kick off the recorder.
    //  Using useEffect (not useCallback) so it reacts to the status change.
    useEffect(() => {
        if (status === "connected" && !isRecording) {
            // Small delay to let both audio tracks fully settle
            const timer = setTimeout(() => {
                startRecording(localStream.current, remoteStream.current);
            }, 500);
            return () => clearTimeout(timer);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [status]);

    // ── Main effect: socket + WebRTC init ──────────────────────────────────────
    useEffect(() => {
        if (!roomId) return;

        let cancelled = false;

        async function init() {
            setStatus("connecting");

            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    audio: true,
                    video: true,
                });
                if (cancelled) return;
                localStream.current = stream;

                if (localVideoRef.current) {
                    localVideoRef.current.srcObject = stream;
                }

                console.log("[WebRTC] camera + microphone access granted");
            } catch (err) {
                console.error("[WebRTC] media access denied:", err);
                setStatus("error");
                return;
            }

            const socket = io(SOCKET_URL, { transports: ["websocket"] });
            socketRef.current = socket;

            socket.on("connect", () => {
                console.log(`[Socket] connected as ${socket.id}`);
                myName.current = socket.id.slice(0, 6);
                socket.emit("join-room", { roomId, userId: socket.id });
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

            socket.on("user-joined", async () => {
                console.log("[Socket] peer joined — creating offer");
                iceCandidateQueue.current = [];
                const pc = createPeerConnection();
                pcRef.current = pc;

                const offer = await pc.createOffer();
                await pc.setLocalDescription(offer);
                socket.emit("offer", { roomId, offer });
                console.log("[WebRTC] offer sent");
            });

            socket.on("offer", async ({ offer }) => {
                console.log("[WebRTC] offer received — creating answer");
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
                // If remoteDescription is not set yet, queue for later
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
                if (pcRef.current) {
                    pcRef.current.close();
                    pcRef.current = null;
                }
                if (remoteVideoRef.current) {
                    remoteVideoRef.current.srcObject = null;
                }
            });

            socket.on("chat-message", ({ sender, text, timestamp }) => {
                setMessages((prev) => [
                    ...prev,
                    { id: Date.now(), sender, text, timestamp, isLocal: false },
                ]);
            });

            socket.on("reaction", ({ emoji }) => {
                addReaction(emoji);
            });
        }

        init();

        return () => {
            cancelled = true;
            localStream.current?.getTracks().forEach((t) => t.stop());
            screenStream.current?.getTracks().forEach((t) => t.stop());
            pcRef.current?.close();
            socketRef.current?.disconnect();
        };
    }, [roomId, createPeerConnection, addReaction]);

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
        if (!pcRef.current) return;

        if (!isSharing) {
            try {
                const screen = await navigator.mediaDevices.getDisplayMedia({
                    video: true,
                });
                screenStream.current = screen;
                const screenTrack = screen.getVideoTracks()[0];

                const sender = pcRef.current
                    .getSenders()
                    .find((s) => s.track?.kind === "video");
                if (sender) await sender.replaceTrack(screenTrack);

                if (localVideoRef.current) {
                    const combined = new MediaStream([
                        screenTrack,
                        ...localStream.current.getAudioTracks(),
                    ]);
                    localVideoRef.current.srcObject = combined;
                }

                screenTrack.onended = () => {
                    stopSharing();
                };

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
            timestamp: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
            }),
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

    // ── Phase 5: Leave (quick exit without summary) ───────────────────────────
    const leaveRoom = useCallback(() => {
        localStream.current?.getTracks().forEach((t) => t.stop());
        screenStream.current?.getTracks().forEach((t) => t.stop());
        pcRef.current?.close();
        socketRef.current?.disconnect();
        setStatus("idle");
    }, []);

    // ── Phase 5: End Meeting (stop recording → upload → get meetingId) ─────────
    //
    // Interview explanation of the flow:
    //   1. stopRecording() calls MediaRecorder.stop() and waits for the
    //      onstop event, which fires after all buffered chunks are flushed.
    //      It returns a Blob containing the full audio recording.
    //   2. We immediately call leaveRoom() to stop all media tracks and
    //      disconnect the socket — the call is over from the user's perspective.
    //   3. uploadRoomAudio() wraps the Blob + metadata in a FormData and POSTs
    //      it to POST /api/room/end.  The server transcribes with Whisper,
    //      summarises with Groq, and returns a meetingId.
    //   4. The caller (MeetingRoom.jsx) receives the meetingId and navigates.
    //
    // @returns {Promise<string>} meetingId
    //
    const endMeeting = useCallback(async () => {
        setSummaryError(null);
        setIsSummarizing(true);

        try {
            // 1. Capture the duration BEFORE stopping
            const duration = getDuration();

            // 2. Stop recording and get the audio Blob
            const audioBlob = await stopRecording();
            if (!audioBlob || audioBlob.size === 0) {
                throw new Error("Recording produced an empty audio file. Is your microphone working?");
            }

            console.log(`[useWebRTC] endMeeting — blob size: ${audioBlob.size} bytes, duration: ${duration}s`);

            // 3. Tear down the call (graceful cleanup before upload)
            leaveRoom();

            // 4. Upload to backend and get meetingId
            const { meetingId } = await uploadRoomAudio(audioBlob, roomId, duration, 2);
            console.log(`[useWebRTC] summary saved as meeting ${meetingId}`);

            return meetingId;
        } catch (err) {
            console.error("[useWebRTC] endMeeting failed:", err);
            setSummaryError(err.message || "Failed to generate meeting summary.");
            setIsSummarizing(false);
            throw err; // let MeetingRoom handle navigation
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

        // Shared
        status,
        isMuted,
        toggleMute,
        leaveRoom,
    };
}
