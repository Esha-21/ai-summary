const mongoose = require("mongoose");

const meetingSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  roomId: {
    type: String,
    default: null,
  },
  duration: {
    type: Number,   
    default: 0,
  },
  participantsCount: {
    type: Number,
    default: 2,
  },
  // ── AI-extracted content 
  // ─────────────────────────────────────────────────────
  transcript: {
    type: String,
    required: true,
  },
  summary: String,
  decisions: {
    type: [String],
    default: [],
  },
  risks: {
    type: [String],
    default: [],
  },
  nextSteps: {
    type: [String],
    default: [],
  },
  sentiment: {
    type: String,
    enum: ["Positive", "Neutral", "Negative"],
    default: "Neutral",
  },
  insights: {
    type: [String],
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Meeting", meetingSchema);
