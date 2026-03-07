const express = require("express");
const router = express.Router();
const { updateTaskStatus, getAllTasks, deleteTask } = require("../controllers/taskcontroller");

router.get("/", getAllTasks);
router.patch("/:id", updateTaskStatus);
router.delete("/:id",deleteTask);
router.patch("/:id", updateTaskStatus);
module.exports = router;