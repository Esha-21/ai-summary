const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const { transcribeAudio } = require("../controllers/audiocontroller");

// Store uploaded audio temporarily in uploads/
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/");
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname) || ".webm";
        cb(null, `audio_${Date.now()}${ext}`);
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB max
    fileFilter: (req, file, cb) => {
        // Accept common audio MIME types
        const allowed = [
            "audio/webm",
            "audio/mp4",
            "audio/ogg",
            "audio/wav",
            "audio/mpeg",
            "video/webm", // Chrome records as video/webm
        ];
        if (allowed.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error(`Unsupported audio type: ${file.mimetype}`));
        }
    },
});

// POST /api/audio/transcribe
router.post("/transcribe", upload.single("audio"), transcribeAudio);

module.exports = router;
