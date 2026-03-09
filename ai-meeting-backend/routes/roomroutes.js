// ──────────────────────────────────────────────────────────────────────────────
// routes/roomroutes.js
//
// POST /api/room/end
//   Accepts a multipart/form-data body with:
//     - audio      : audio/webm or video/webm file (MediaRecorder output)
//     - roomId     : string
//     - duration   : number (seconds)
//     - participants: number (always 2)
//
// Multer config mirrors audioroutes.js (same MIME types, 25 MB limit).
// Audio is stored temporarily in uploads/ and deleted by the controller.
// ──────────────────────────────────────────────────────────────────────────────

const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const { endRoom, joinRoom, getRoomParticipants } = require("../controllers/roomcontroller");

// ── Multer: disk storage ──────────────────────────────────────────────────────
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, "uploads/"),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname) || ".webm";
        cb(null, `room_${Date.now()}${ext}`);
    },
});

// Accept the same MIME types that Chrome / Firefox / Safari emit from
// MediaRecorder — "audio/webm" is the most common, "video/webm" because
// Chrome labels its audio-only MediaRecorder output as video/webm.
const ALLOWED_TYPES = [
    "audio/webm",
    "audio/mp4",
    "audio/ogg",
    "audio/wav",
    "audio/mpeg",
    "video/webm", // Chrome MediaRecorder reports this for audio-only streams
];

const upload = multer({
    storage,
    limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB
    fileFilter: (req, file, cb) => {
        if (ALLOWED_TYPES.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error(`Unsupported audio type: ${file.mimetype}`));
        }
    },
});

// POST /api/room/end
router.post("/end", upload.single("audio"), endRoom);

// POST /api/room/join — record participant joining (must be before /:roomId)
router.post("/join", joinRoom);

// GET /api/room/:roomId/participants
router.get("/:roomId/participants", getRoomParticipants);

module.exports = router;
