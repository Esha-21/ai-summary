const Task = require("../models/task");

// const updateTaskStatus = async (req, res) => {
//   try {
//     const { status } = req.body;

//     const task = await Task.findByIdAndUpdate(
//       req.params.id,
//       { status },
//       { new: true }
//     );

//     res.json(task);
//   } catch (error) {
//     res.status(500).json({ message: "Error updating task" });
//   }
// };
const updateTaskStatus = async (req, res) => {
  try {
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { returnDocument: 'after' }
    );

    res.json(task);
  } catch (error) {
    res.status(500).json({ message: "Error updating task" });
  }
};

const getAllTasks = async (req, res) => {
  try {
    const tasks = await Task.find();
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: "Error fetching tasks" });
  }
};

const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    await task.deleteOne();

    res.json({ message: "Task deleted successfully" });

  } catch (error) {
    res.status(500).json({ message: "Error deleting task" });
  }
};

module.exports = { updateTaskStatus, getAllTasks , deleteTask };