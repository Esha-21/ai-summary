const Meeting = require("../models/meeting");
const Task = require("../models/task");
const { generateMeetingInsights } = require("../services/openaiservice");

const createMeeting = async (req, res) => {
  try {
    const { title, transcript } = req.body;

    if (!title || !transcript) {
      return res.status(400).json({ message: "Title and Transcript required" });
    }

    const aiResult = await generateMeetingInsights(transcript);

    // Sanitise sentiment to allowed enum values
    const allowedSentiments = ["Positive", "Neutral", "Negative"];
    const sentiment = allowedSentiments.includes(aiResult.sentiment)
      ? aiResult.sentiment
      : "Neutral";

    const newMeeting = await Meeting.create({
      title,
      transcript,
      summary: aiResult.summary,
      decisions: aiResult.decisions || [],
      risks: aiResult.risks || [],
      sentiment,
      insights: aiResult.insights || [],
    });

    const createdTasks = [];

    for (const item of aiResult.actionItems || []) {
      let deadline = null;
      if (item.deadline) {
        const parsed = new Date(item.deadline);
        if (!isNaN(parsed)) deadline = parsed;
      }

      const task = await Task.create({
        meetingId: newMeeting._id,
        task: item.task,
        assignedTo: item.assignedTo,
        deadline,
      });

      createdTasks.push(task);
    }

    res.status(201).json({
      meeting: newMeeting,
      tasks: createdTasks,
    });

  } catch (error) {
    console.error("createMeeting error:", error);
    res.status(500).json({ message: "Error creating meeting" });
  }
};

const getMeetingById = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) return res.status(404).json({ message: "Meeting not found" });

    const tasks = await Task.find({ meetingId: meeting._id });
    res.json({ meeting, tasks });
  } catch (error) {
    res.status(500).json({ message: "Error fetching meeting" });
  }
};

const deleteMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) return res.status(404).json({ message: "Meeting not found" });

    await Task.deleteMany({ meetingId: meeting._id });
    await meeting.deleteOne();

    res.json({ message: "Meeting and related tasks deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting meeting" });
  }
};

const getAllMeetings = async (req, res) => {
  try {
    const meetings = await Meeting.find().sort({ createdAt: -1 });
    res.json(meetings);
  } catch (error) {
    res.status(500).json({ message: "Error fetching meetings" });
  }
};

module.exports = { createMeeting, getMeetingById, deleteMeeting, getAllMeetings };