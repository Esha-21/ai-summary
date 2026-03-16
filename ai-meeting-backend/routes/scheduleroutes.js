// ─────────────────────────────────────────────────────────────────────────────
// scheduleroutes.js
// REST API for meeting scheduling
// ─────────────────────────────────────────────────────────────────────────────

const express = require("express");
const router = express.Router();

const {
    scheduleMeeting,
    getScheduledMeetings,
    getUpcomingMeetings,
    getNotifications,
    startMeeting,
    completeMeeting,
    deleteScheduledMeeting,
} = require("../controllers/schedulecontroller");

// IMPORTANT: specific routes (/upcoming) MUST be registered before /:id
router.get("/notifications", getNotifications);
router.get("/upcoming", getUpcomingMeetings);

router.get("/", getScheduledMeetings);
router.post("/", scheduleMeeting);
router.put("/:id/start", startMeeting);
router.put("/:id/complete", completeMeeting);
router.delete("/:id", deleteScheduledMeeting);

module.exports = router;
