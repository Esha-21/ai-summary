const Meeting = require("../models/meeting");
const Task = require("../models/task");

const getDashboardStats = async (req, res) => {
  try {
    const totalMeetings = await Meeting.countDocuments();
    const totalTasks = await Task.countDocuments();
    const completedTasks = await Task.countDocuments({ status: "Completed" });
    const pendingTasks = await Task.countDocuments({ status: "Pending" });

    const overdueTasks = await Task.countDocuments({
      status: { $ne: "Completed" },
      deadline: { $lt: new Date() }
    });

    // Sentiment breakdown
    const sentimentPositive = await Meeting.countDocuments({ sentiment: "Positive" });
    const sentimentNeutral = await Meeting.countDocuments({ sentiment: "Neutral" });
    const sentimentNegative = await Meeting.countDocuments({ sentiment: "Negative" });

    // Meetings with at least one risk
    const meetingsWithRisks = await Meeting.countDocuments({
      risks: { $exists: true, $not: { $size: 0 } }
    });

    // Total risks across all meetings (aggregate)
    const riskAgg = await Meeting.aggregate([
      { $project: { riskCount: { $size: { $ifNull: ["$risks", []] } } } },
      { $group: { _id: null, total: { $sum: "$riskCount" } } }
    ]);
    const totalRisks = riskAgg[0]?.total ?? 0;

    // Total insights count
    const insightAgg = await Meeting.aggregate([
      { $project: { insightCount: { $size: { $ifNull: ["$insights", []] } } } },
      { $group: { _id: null, total: { $sum: "$insightCount" } } }
    ]);
    const totalInsights = insightAgg[0]?.total ?? 0;

    res.json({
      totalMeetings,
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
      sentiment: {
        positive: sentimentPositive,
        neutral: sentimentNeutral,
        negative: sentimentNegative,
      },
      meetingsWithRisks,
      totalRisks,
      totalInsights,
    });

  } catch (error) {
    console.error("getDashboardStats error:", error);
    res.status(500).json({ message: "Error fetching stats" });
  }
};

module.exports = { getDashboardStats };