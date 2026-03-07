// const express = require("express");
// const router = express.Router();
// const { createMeeting } = require("../controllers/meetingcontroller");

// router.post("/", createMeeting);

// module.exports = router;
const express = require("express");
const router = express.Router();

const {
  createMeeting,
  getMeetingById,
  deleteMeeting,
  getAllMeetings
} = require("../controllers/meetingcontroller");

// NOTE: GET "/" must be defined BEFORE GET "/:id" so Express matches it first.
router.get("/", getAllMeetings);
router.post("/", createMeeting);
router.get("/:id", getMeetingById);
router.delete("/:id", deleteMeeting);

module.exports = router;