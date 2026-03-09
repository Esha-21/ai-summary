// ──────────────────────────────────────────────────────────────────────────────
// controllers/roomcontroller.js
//
// Handles POST /api/room/end
//
// Full flow:
//   1. Validate: audio file + body fields present
//   2. Transcribe audio → text  (via Groq Whisper)
//   3. Generate structured summary JSON (via Groq LLM)
//   4. Persist Meeting + Task documents in MongoDB
//   5. Delete the temp audio file regardless of success/failure
//   6. Return { meetingId }
//
// This controller is intentionally thin — all AI logic lives in
// services/roomSummaryService.js so it stays independently testable.
// ──────────────────────────────────────────────────────────────────────────────

const fs = require("fs");
const path = require("path");
const Meeting = require("../models/meeting");
const Task = require("../models/task");
const Participant = require("../models/participant");
const {
    transcribeAudio,
    generateRoomSummary,
} = require("../services/roomSummaryService");

const endRoom = async (req, res) => {
    // multer stores the file at req.file.path
    const filePath = req.file ? path.resolve(req.file.path) : null;

    try {
        // ── Step 1: Validate inputs ───────────────────────────────────────────────
        if (!req.file) {
            return res.status(400).json({ message: "No audio file uploaded." });
        }

        const roomId = req.body.roomId?.trim();
        const duration = parseInt(req.body.duration, 10) || 0;
        const participantsCount = parseInt(req.body.participants, 10) || 2;

        if (!roomId) {
            return res.status(400).json({ message: "roomId is required." });
        }

        console.log(
            `[roomController] endRoom — room: ${roomId}, duration: ${duration}s, participants: ${participantsCount}`
        );

        // ── Step 2: Transcribe audio ──────────────────────────────────────────────
        console.log("[roomController] transcribing audio…");
        const transcript = await transcribeAudio(filePath);

        // ── Step 3: Generate structured summary ───────────────────────────────────
        console.log("[roomController] generating structured summary…");
        const aiResult = await generateRoomSummary(transcript, {
            roomId,
            duration,
            participants: participantsCount,
        });

        // ── Step 4a: Save Meeting ─────────────────────────────────────────────────
        const meeting = await Meeting.create({
            // Use the AI-generated title; fall back gracefully
            title: aiResult.title || `Meeting in room ${roomId}`,
            roomId,
            duration,
            participantsCount,
            transcript,
            summary: aiResult.summary || "",
            decisions: aiResult.decisions || [],
            risks: aiResult.risks || [],
            nextSteps: aiResult.nextSteps || [],
            sentiment: aiResult.sentiment || "Neutral",
            insights: aiResult.insights || [],
        });

        // ── Step 4b: Save Action Items as Tasks ───────────────────────────────────
        const createdTasks = [];
        for (const item of aiResult.actionItems || []) {
            let deadline = null;
            if (item.deadline) {
                const parsed = new Date(item.deadline);
                if (!isNaN(parsed)) deadline = parsed;
            }

            const task = await Task.create({
                meetingId: meeting._id,
                task: item.task,
                assignedTo: item.assignedTo || "Unknown",
                deadline,
            });
            createdTasks.push(task);
        }

        console.log(
            `[roomController] saved meeting ${meeting._id} with ${createdTasks.length} tasks.`
        );

        // ── Step 5: Respond ───────────────────────────────────────────────────────
        return res.status(201).json({ meetingId: meeting._id });
    } catch (error) {
        console.error("[roomController] endRoom error:", error.message);
        return res
            .status(500)
            .json({ message: "Failed to process meeting.", error: error.message });
    } finally {
        // ── Step 6: Always clean up temp file ────────────────────────────────────
        if (filePath) {
            fs.unlink(filePath, (err) => {
                if (err) console.warn("[roomController] temp file cleanup failed:", err.message);
            });
        }
    }
};

// POST /api/room/join — record a participant joining a room
const joinRoom = async (req, res) => {
    try {
        const { roomId, name, email } = req.body;
        if (!roomId || !name || !email) {
            return res.status(400).json({ message: "roomId, name, and email are required" });
        }
        const participant = await Participant.create({
            roomId: roomId.trim(),
            name: name.trim(),
            email: email.trim(),
        });
        res.status(201).json(participant);
    } catch (error) {
        console.error("[roomController] joinRoom error:", error.message);
        res.status(500).json({ message: "Failed to record participant" });
    }
};

// GET /api/room/:roomId/participants — list all participants for a room
const getRoomParticipants = async (req, res) => {
    try {
        const participants = await Participant.find({ roomId: req.params.roomId }).sort({ joinedAt: 1 });
        res.json(participants);
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch participants" });
    }
};

module.exports = { endRoom, joinRoom, getRoomParticipants };
