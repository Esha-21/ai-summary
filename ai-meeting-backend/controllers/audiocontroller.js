const fs = require("fs");
const path = require("path");
const Groq = require("groq-sdk");

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const transcribeAudio = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: "No audio file uploaded" });
    }

    const filePath = path.resolve(req.file.path);

    try {
        const transcription = await groq.audio.transcriptions.create({
            file: fs.createReadStream(filePath),
            model: "whisper-large-v3",
            response_format: "json",
            language: "en",
        });

        res.json({ transcript: transcription.text });
    } catch (error) {
        console.error("Whisper transcription error:", error);
        res.status(500).json({ message: "Transcription failed", error: error.message });
    } finally {
        // Clean up temp file
        fs.unlink(filePath, (err) => {
            if (err) console.warn("Failed to delete temp audio file:", err.message);
        });
    }
};

module.exports = { transcribeAudio };
