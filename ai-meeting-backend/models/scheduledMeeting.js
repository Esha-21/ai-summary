const mongoose = require("mongoose");

const scheduledMeetingSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true,
    },
    roomId: {
        type: String,
        required: true,
        unique: true,
    },
    scheduledAt: {
        type: Date,
        required: true,
    },
    invitedEmails: {
        type: [String],
        default: [],
    },
    reminderSent: {
        type: Boolean,
        default: false,
    },
    status: {
        type: String,
        enum: ["scheduled", "ongoing", "completed"],
        default: "scheduled",
    },
    // Once a meeting ends the AI summary meeting _id is stored here for linking
    summaryMeetingId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Meeting",
        default: null,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model("ScheduledMeeting", scheduledMeetingSchema);
