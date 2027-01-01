
const express = require("express");

const router = express.Router();

const {
    getTasks,
    getTaskStats,
    createTask,
    updateTask,
    deleteTask
} = require("../controllers/taskController");

// GET - Dashboard Statistics
router.get("/stats", getTaskStats);

// GET - All tasks
router.get("/", getTasks);

// POST - Create task
router.post("/", createTask);

// PUT - Update task
router.put("/:id", updateTask);

// DELETE - Delete task
router.delete("/:id", deleteTask);

module.exports = router;
