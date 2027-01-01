
const Task = require("../models/Task");
const mongoose = require("mongoose");

const validStatuses = ["Pending", "In-Progress", "Completed"];
const validPriorities = ["Low", "Medium", "High"];

// VALIDATE TASK ID
const isValidId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

// VALIDATE TASK DATA
const validateTaskData = (data, isUpdate = false) => {
    const errors = [];

    if (!isUpdate || data.title !== undefined) {
        if (
            typeof data.title !== "string" ||
            !data.title.trim()
        ) {
            errors.push("Task title is required");
        }
    }

    if (
        data.description !== undefined &&
        typeof data.description !== "string"
    ) {
        errors.push("Description must be text");
    }

    if (
        data.status !== undefined &&
        !validStatuses.includes(data.status)
    ) {
        errors.push("Invalid task status");
    }

    if (
        data.priority !== undefined &&
        !validPriorities.includes(data.priority)
    ) {
        errors.push("Invalid task priority");
    }

    if (
        data.dueDate !== undefined &&
        data.dueDate !== null &&
        data.dueDate !== ""
    ) {
        const date = new Date(data.dueDate);

        if (isNaN(date.getTime())) {
            errors.push("Invalid due date");
        }
    }

    return errors;
};

// GET TASKS WITH PAGINATION, SEARCH AND FILTER
const getTasks = async (req, res) => {
    try {
        const page = Math.max(
            parseInt(req.query.page) || 1,
            1
        );

        const limit = Math.min(
            Math.max(parseInt(req.query.limit) || 5, 1),
            100
        );

        const skip = (page - 1) * limit;

        const search = (
            typeof req.query.search === "string"
                ? req.query.search
                : ""
        ).trim();

        const status = req.query.status;
        const sort = req.query.sort || "newest";

        if (
            status &&
            status !== "All" &&
            !validStatuses.includes(status)
        ) {
            return res.status(400).json({
                message: "Invalid status filter"
            });
        }

        const validSorts = [
            "newest",
            "oldest",
            "priority",
            "dueDate"
        ];

        if (!validSorts.includes(sort)) {
            return res.status(400).json({
                message: "Invalid sorting option"
            });
        }

        const filter = {};

        if (search) {
            const safeSearch = search.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.title = {
                $regex: safeSearch,
                $options: "i"
            };
        }

        if (status && status !== "All") {
            filter.status = status;
        }

        let sortStage = {};

        if (sort === "newest") {
            sortStage = { createdAt: -1 };
        } else if (sort === "oldest") {
            sortStage = { createdAt: 1 };
        } else if (sort === "priority") {
            sortStage = {
                priorityOrder: 1,
                createdAt: -1
            };
        } else if (sort === "dueDate") {
            sortStage = {
                dueDateMissing: 1,
                dueDate: 1,
                createdAt: -1
            };
        }

        const pipeline = [
            { $match: filter }
        ];

        if (sort === "priority") {
            pipeline.push({
                $addFields: {
                    priorityOrder: {
                        $switch: {
                            branches: [
                                {
                                    case: {
                                        $eq: ["$priority", "High"]
                                    },
                                    then: 1
                                },
                                {
                                    case: {
                                        $eq: ["$priority", "Medium"]
                                    },
                                    then: 2
                                },
                                {
                                    case: {
                                        $eq: ["$priority", "Low"]
                                    },
                                    then: 3
                                }
                            ],
                            default: 4
                        }
                    }
                }
            });
        }

        if (sort === "dueDate") {
            pipeline.push({
                $addFields: {
                    dueDateMissing: {
                        $cond: [
                            { $eq: ["$dueDate", null] },
                            1,
                            0
                        ]
                    }
                }
            });
        }

        pipeline.push(
            { $sort: sortStage },
            { $skip: skip },
            { $limit: limit }
        );

        const [tasks, totalTasks] = await Promise.all([
            Task.aggregate(pipeline),
            Task.countDocuments(filter)
        ]);

        res.status(200).json({
            tasks,
            totalTasks,
            totalPages: Math.ceil(totalTasks / limit),
            currentPage: page
        });

    } catch (error) {
        console.error("Fetch error:", error);

        res.status(500).json({
            message: "Unable to fetch tasks"
        });
    }
};

// GET DASHBOARD STATISTICS
const getTaskStats = async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const stats = await Task.aggregate([
            {
                $group: {
                    _id: null,
                    totalTasks: { $sum: 1 },

                    pendingTasks: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "Pending"] },
                                1,
                                0
                            ]
                        }
                    },

                    inProgressTasks: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "In-Progress"] },
                                1,
                                0
                            ]
                        }
                    },

                    completedTasks: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "Completed"] },
                                1,
                                0
                            ]
                        }
                    },

                    overdueTasks: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $ne: ["$dueDate", null] },
                                        { $lt: ["$dueDate", today] },
                                        { $ne: ["$status", "Completed"] }
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    totalTasks: 1,
                    pendingTasks: 1,
                    inProgressTasks: 1,
                    completedTasks: 1,
                    overdueTasks: 1
                }
            }
        ]);

        res.status(200).json(
            stats[0] || {
                totalTasks: 0,
                pendingTasks: 0,
                inProgressTasks: 0,
                completedTasks: 0,
                overdueTasks: 0
            }
        );

    } catch (error) {
        console.error("Statistics error:", error);

        res.status(500).json({
            message: "Unable to fetch task statistics"
        });
    }
};

// CREATE TASK
const createTask = async (req, res) => {
    try {
        const {
            title,
            description,
            status,
            priority,
            dueDate
        } = req.body;

        const errors = validateTaskData(req.body);

        if (errors.length > 0) {
            return res.status(400).json({
                message: errors[0]
            });
        }

        const task = await Task.create({
            title: title.trim(),
            description:
                typeof description === "string"
                    ? description.trim()
                    : "",
            status: status || "Pending",
            priority: priority || "Medium",
            dueDate: dueDate || null
        });

        res.status(201).json(task);

    } catch (error) {
        res.status(500).json({
            message: "Unable to create task"
        });
    }
};

// UPDATE TASK
const updateTask = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid task ID"
            });
        }

        const errors = validateTaskData(req.body, true);

        if (errors.length > 0) {
            return res.status(400).json({
                message: errors[0]
            });
        }

        const allowedFields = [
            "title",
            "description",
            "status",
            "priority",
            "dueDate"
        ];

        const updateData = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        });

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: "No valid fields provided"
            });
        }

        if (updateData.title !== undefined) {
            updateData.title = updateData.title.trim();
        }

        if (updateData.description !== undefined) {
            updateData.description =
                updateData.description.trim();
        }

        if (updateData.dueDate === "") {
            updateData.dueDate = null;
        }

        const task = await Task.findByIdAndUpdate(
            id,
            updateData,
            {
                new: true,
                runValidators: true
            }
        );

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        res.status(200).json(task);

    } catch (error) {
        res.status(500).json({
            message: "Unable to update task"
        });
    }
};

// DELETE TASK
const deleteTask = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid task ID"
            });
        }

        const task = await Task.findByIdAndDelete(id);

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        res.status(200).json({
            message: "Task deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to delete task"
        });
    }
};

module.exports = {
    getTasks,
    getTaskStats,
    createTask,
    updateTask,
    deleteTask
};
