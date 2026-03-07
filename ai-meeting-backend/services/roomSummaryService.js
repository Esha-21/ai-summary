// ──────────────────────────────────────────────────────────────────────────────
// services/roomSummaryService.js
//
// Responsibility: ALL AI calls for the room-end flow live here.
//   1. transcribeAudio(filePath) → Groq Whisper → transcript string
//   2. generateRoomSummary(transcript, meta) → Groq LLM → structured JSON
//
// Keeping this separate from the controller means the controller stays thin
// and the AI logic is independently testable and swappable.
// ──────────────────────────────────────────────────────────────────────────────

const fs = require("fs");
const Groq = require("groq-sdk");

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// ── 1. Whisper Transcription ──────────────────────────────────────────────────
//
// Sends the raw audio file to Groq's Whisper endpoint.
// Returns the raw transcript string on success.
// Throws on failure so the controller can catch and clean up.
//
const transcribeAudio = async (filePath) => {
    const transcription = await groq.audio.transcriptions.create({
        file: fs.createReadStream(filePath),
        model: "whisper-large-v3",
        response_format: "json",
        language: "en",
    });

    const text = transcription.text?.trim();
    if (!text) throw new Error("Whisper returned an empty transcript.");

    console.log(`[roomSummaryService] transcript length: ${text.length} chars`);
    return text;
};

// ── 2. Groq LLM — Structured Meeting Summary ──────────────────────────────────
//
// Interview explanation of this pattern:
//   We give the model a strict system prompt ("return ONLY valid JSON") and a
//   detailed user prompt that names every field we expect.  The model can still
//   hallucinate extra prose, so we defensively:
//     (a) strip markdown fences with .replace(/```json|```/g, "")
//     (b) use a regex to extract the first {…} block
//     (c) JSON.parse inside a try/catch so a bad response never crashes the server.
//
// @param {string} transcript - raw Whisper text
// @param {{ roomId: string, duration: number, participants: number }} meta
// @returns {object} parsed AI result
//
const generateRoomSummary = async (transcript, meta) => {
    const { roomId, duration, participants } = meta;

    const completion = await groq.chat.completions.create({
        model: "llama-3.1-8b-instant",
        temperature: 0.2,
        messages: [
            {
                role: "system",
                content: `
You are an AI Meeting Intelligence System.
You must return ONLY valid JSON — no explanations, no markdown fences, no extra text.
All keys must use double quotes.
`.trim(),
            },
            {
                role: "user",
                content: `
Analyze the following meeting transcript from a ${participants}-person video call that lasted ${Math.round(duration / 60)} minutes.
Return STRICT valid JSON in EXACTLY this format:

{
  "title": "A short, descriptive title for this meeting (max 8 words)",
  "summary": "Professional executive summary (max 150 words). Rephrase content; do not copy sentences verbatim.",
  "decisions": ["Each important decision taken during the meeting"],
  "actionItems": [
    {
      "task": "Clear, specific task description",
      "assignedTo": "Person responsible (use 'Unknown' if not mentioned)",
      "deadline": "ISO date YYYY-MM-DD if mentioned, otherwise null"
    }
  ],
  "risks": ["Potential project risks such as tight deadlines, dependency conflicts, resource overload, unclear ownership, or budget concerns"],
  "nextSteps": ["Forward-looking follow-up actions that are broader than individual tasks — strategic or process steps"],
  "sentiment": "Classify overall tone: Positive, Neutral, or Negative",
  "insights": ["Intelligent observations: number of tasks, deadline pressure, workload distribution, delivery risks, productivity signals"]
}

Rules:
- Return ONLY valid JSON. No extra text before or after.
- If a section has no data, return an empty array [].
- If sentiment is unclear, default to "Neutral".
- Room ID for reference: ${roomId}

Transcript:
"""
${transcript}
"""
`.trim(),
            },
        ],
    });

    const raw = completion.choices[0]?.message?.content ?? "";

    // ── Safe JSON parsing ────────────────────────────────────────────────────────
    // Step 1: strip any markdown code fences the model may emit
    const stripped = raw.replace(/```json|```/gi, "").trim();

    // Step 2: extract the first {…} block (handles leading/trailing prose)
    const jsonMatch = stripped.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
        console.error("[roomSummaryService] raw LLM response:\n", raw);
        throw new Error("LLM did not return a valid JSON object.");
    }

    // Step 3: parse with a human-readable error
    let parsed;
    try {
        parsed = JSON.parse(jsonMatch[0]);
    } catch (err) {
        console.error("[roomSummaryService] JSON parse failed:\n", jsonMatch[0]);
        throw new Error(`LLM response was not valid JSON: ${err.message}`);
    }

    // Step 4: enforce allowed sentiment values
    const ALLOWED_SENTIMENTS = ["Positive", "Neutral", "Negative"];
    if (!ALLOWED_SENTIMENTS.includes(parsed.sentiment)) {
        parsed.sentiment = "Neutral";
    }

    console.log("[roomSummaryService] summary generated successfully.");
    return parsed;
};

module.exports = { transcribeAudio, generateRoomSummary };
