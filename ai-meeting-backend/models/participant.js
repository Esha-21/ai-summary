const mongoose = require("mongoose");

const participantSchema = new mongoose.Schema({
    roomId:   { type: String, required: true, index: true },
    name:     { type: String, required: true },
    email:    { type: String, required: true },
    joinedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Participant", participantSchema);
