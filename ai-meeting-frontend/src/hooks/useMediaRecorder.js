// ──────────────────────────────────────────────────────────────────────────────
// hooks/useMediaRecorder.js
//
// Responsibility: record a combined audio stream from two MediaStream objects
// (local mic + remote peer) and return a Blob when stopped.
//
// HOW THE AUDIO MIX WORKS (interview explanation):
//
//   The Web Audio API gives us an AudioContext — a processing graph where each
//   node is a unit of work.  We:
//     1. createMediaStreamSource(localStream)  → node that reads local mic
//     2. createMediaStreamSource(remoteStream) → node that reads remote audio
//     3. createMediaStreamDestination()        → a sink whose .stream property
//        is a NEW MediaStream we can feed to MediaRecorder
//     4. connect() both source nodes to the destination
//     5. new MediaRecorder(destination.stream) records the mixed audio
//
//   This is entirely in-browser — no server is involved during the call.
//   The result is a single audio/webm Blob we upload only at the end.
//
// Public API:
//   startRecording(localStream, remoteStream) → void
//   stopRecording()  → Promise<Blob>
//   isRecording      → bool
// ──────────────────────────────────────────────────────────────────────────────

import { useRef, useState, useCallback } from "react";

export function useMediaRecorder() {
    const mediaRecorderRef = useRef(null);
    const audioContextRef = useRef(null);
    const chunksRef = useRef([]);
    const startTimeRef = useRef(null);

    const [isRecording, setIsRecording] = useState(false);

    // ── startRecording ──────────────────────────────────────────────────────────
    const startRecording = useCallback((localStream, remoteStream) => {
        // Guard: already recording
        if (mediaRecorderRef.current) {
            console.warn("[useMediaRecorder] already recording — ignoring startRecording call.");
            return;
        }

        try {
            // Build the Web Audio mix graph
            const ctx = new AudioContext();
            audioContextRef.current = ctx;

            const destination = ctx.createMediaStreamDestination();

            // Connect local mic audio
            if (localStream && localStream.getAudioTracks().length > 0) {
                const localSource = ctx.createMediaStreamSource(localStream);
                localSource.connect(destination);
            } else {
                console.warn("[useMediaRecorder] local stream has no audio tracks.");
            }

            // Connect remote peer audio
            if (remoteStream && remoteStream.getAudioTracks().length > 0) {
                const remoteSource = ctx.createMediaStreamSource(remoteStream);
                remoteSource.connect(destination);
            } else {
                console.warn("[useMediaRecorder] remote stream has no audio tracks — will record local only.");
            }

            // Determine the best supported MIME type
            const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
                ? "audio/webm;codecs=opus"
                : MediaRecorder.isTypeSupported("audio/webm")
                    ? "audio/webm"
                    : ""; // let the browser pick

            const rec = new MediaRecorder(
                destination.stream,
                mimeType ? { mimeType } : {}
            );

            chunksRef.current = [];

            rec.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) {
                    chunksRef.current.push(e.data);
                }
            };

            rec.start(1000); // collect a chunk every 1 s
            mediaRecorderRef.current = rec;
            startTimeRef.current = Date.now();
            setIsRecording(true);

            console.log(`[useMediaRecorder] recording started (mimeType: ${rec.mimeType})`);
        } catch (err) {
            console.error("[useMediaRecorder] startRecording failed:", err);
        }
    }, []);

    // ── stopRecording ───────────────────────────────────────────────────────────
    // Returns a Promise that resolves with the completed audio Blob.
    const stopRecording = useCallback(() => {
        return new Promise((resolve, reject) => {
            const rec = mediaRecorderRef.current;
            if (!rec || rec.state === "inactive") {
                console.warn("[useMediaRecorder] stopRecording called but not recording.");
                return resolve(null);
            }

            rec.onstop = () => {
                const mimeType = rec.mimeType || "audio/webm";
                const blob = new Blob(chunksRef.current, { type: mimeType });
                console.log(`[useMediaRecorder] recording stopped. blob size: ${blob.size} bytes`);

                // Clean up
                mediaRecorderRef.current = null;
                chunksRef.current = [];
                if (audioContextRef.current) {
                    audioContextRef.current.close();
                    audioContextRef.current = null;
                }
                setIsRecording(false);
                resolve(blob);
            };

            rec.onerror = (e) => {
                console.error("[useMediaRecorder] MediaRecorder error:", e.error);
                reject(e.error);
            };

            if (rec.state === "recording") {
                try { rec.requestData(); } catch (err) { /* non-blocking */ }
            }
            rec.stop();
        });
    }, []);

    // ── getDuration ─────────────────────────────────────────────────────────────
    // Returns elapsed recording time in seconds (0 if not started).
    const getDuration = useCallback(() => {
        if (!startTimeRef.current) return 0;
        return Math.round((Date.now() - startTimeRef.current) / 1000);
    }, []);

    return { startRecording, stopRecording, getDuration, isRecording };
}
