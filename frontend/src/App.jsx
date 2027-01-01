
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Trash2,
  CheckCircle,
  Pencil,
  X,
  CalendarDays,
  Flag,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  Clock,
  AlertTriangle
} from "lucide-react";

import API from "./api";
import "./App.css";

function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [editingId, setEditingId] = useState(null);

  const [priority, setPriority] = useState("Medium");
  const [dueDate, setDueDate] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Sorting
  const [sort, setSort] = useState("newest");

  // Loading and Error
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Dashboard Statistics
  const [stats, setStats] = useState({
    totalTasks: 0,
    pendingTasks: 0,
    inProgressTasks: 0,
    completedTasks: 0,
    overdueTasks: 0
  });

  // Fetch Tasks
  const fetchTasks = async (
    page = currentPage,
    searchValue = search,
    statusValue = status
  ) => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get(
        `/tasks?page=${page}&limit=5&search=${encodeURIComponent(searchValue)}&status=${encodeURIComponent(statusValue)}&sort=${sort}`
      );

      setTasks(response.data.tasks);
      setTotalPages(response.data.totalPages);
      setCurrentPage(response.data.currentPage);

    } catch (err) {
      console.error("Fetch error:", err);
      setError("Unable to load tasks. Please try again.");

    } finally {
      setLoading(false);
    }
  };

  // Fetch Dashboard Statistics
  const fetchStats = async () => {
    try {
      const response = await API.get("/tasks/stats");
      setStats(response.data);

    } catch (err) {
      console.error("Statistics error:", err);
      setError("Unable to load dashboard statistics.");
    }
  };

  // Initial and Automatic Fetch
  useEffect(() => {
    fetchTasks(currentPage, search, status);
  }, [currentPage, search, status, sort]);

  // Fetch Statistics
  useEffect(() => {
    fetchStats();
  }, []);

  // Add or Update Task
  const addTask = async (e) => {
    e.preventDefault();

    if (!title.trim()) {
      setError("Task title is required.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const taskData = {
        title: title.trim(),
        description,
        priority,
        dueDate: dueDate || null
      };

      if (editingId) {
        await API.put(`/tasks/${editingId}`, taskData);
      } else {
        await API.post("/tasks", taskData);
      }

      cancelEdit();
      setCurrentPage(1);

      await Promise.all([
        fetchTasks(1, search, status),
        fetchStats()
      ]);

    } catch (err) {
      console.error("Save error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to save task. Please try again."
      );

    } finally {
      setSaving(false);
    }
  };

  // Edit Task
  const editTask = (task) => {
    setEditingId(task._id);
    setTitle(task.title);
    setDescription(task.description || "");
    setPriority(task.priority || "Medium");

    setDueDate(
      task.dueDate
        ? new Date(task.dueDate).toISOString().substring(0, 10)
        : ""
    );

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  // Cancel Edit
  const cancelEdit = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setPriority("Medium");
    setDueDate("");
  };

  // Update Task Status
  const updateTask = async (id, currentStatus) => {
    try {
      setError("");

      const nextStatus =
        currentStatus === "Completed"
          ? "Pending"
          : "Completed";

      await API.put(`/tasks/${id}`, {
        status: nextStatus
      });

      await Promise.all([
        fetchTasks(),
        fetchStats()
      ]);

    } catch (err) {
      console.error("Update error:", err);
      setError("Unable to update task. Please try again.");
    }
  };

  // Delete Task
  const deleteTask = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmDelete) return;

    try {
      setError("");

      await API.delete(`/tasks/${id}`);

      const nextPage =
        tasks.length === 1 && currentPage > 1
          ? currentPage - 1
          : currentPage;

      if (nextPage !== currentPage) {
        setCurrentPage(nextPage);
      } else {
        await fetchTasks();
      }

      await fetchStats();

    } catch (err) {
      console.error("Delete error:", err);
      setError("Unable to delete task. Please try again.");
    }
  };

  return (
    <div className="app">

      {/* Navigation Bar */}
      <header className="navbar">
        <h2>TaskFlow</h2>
        <span>Smart Task Manager</span>
      </header>

      <main className="container">

        <h1>My Dashboard</h1>

        <p className="subtitle">
          Organize your work. Achieve your goals.
        </p>

        {/* Dashboard Statistics */}
        <section className="stats">

          <div className="stat-card">
            <h3>{stats.totalTasks}</h3>
            <p>Total Tasks</p>
          </div>

          <div className="stat-card">
            <h3>{stats.pendingTasks}</h3>
            <p>Pending Tasks</p>
          </div>

          <div className="stat-card">
            <h3>{stats.inProgressTasks}</h3>
            <p>In-Progress Tasks</p>
          </div>

          <div className="stat-card">
            <h3>{stats.completedTasks}</h3>
            <p>Completed Tasks</p>
          </div>

          <div className="stat-card">
            <h3>{stats.overdueTasks}</h3>
            <p>Overdue Tasks</p>
          </div>

        </section>

        {/* Add / Edit Task */}
        <section className="task-form">

          <h2>
            {editingId ? (
              <>
                <Pencil size={20} />
                Edit Task
              </>
            ) : (
              <>
                <Plus size={20} />
                Add New Task
              </>
            )}
          </h2>

          <form onSubmit={addTask}>

            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter task title"
              required
            />

            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter description"
            />

            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="Low">Low Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="High">High Priority</option>
            </select>

            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />

            <button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <LoaderCircle size={16} />
                  Saving...
                </>
              ) : (
                editingId ? "Update Task" : "Add Task"
              )}
            </button>

            {editingId && (
              <button
                type="button"
                className="delete-btn"
                onClick={cancelEdit}
              >
                <X size={16} /> Cancel
              </button>
            )}

          </form>
        </section>

        {/* Task List */}
        <section className="task-section">

          <div className="task-heading">

            <h2>My Tasks</h2>

            <div className="filters">

              <div className="search-box">
                <Search size={18} />

                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search tasks..."
                />
              </div>

              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="All">All</option>
                <option value="Pending">Pending</option>
                <option value="In-Progress">In-Progress</option>
                <option value="Completed">Completed</option>
              </select>

              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="priority">High Priority First</option>
                <option value="dueDate">
                  Due Date - Earliest First
                </option>
              </select>

            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="error-message">
              <AlertCircle size={20} />
              <span>{error}</span>

              <button
                type="button"
                onClick={() => {
                  fetchTasks();
                  fetchStats();
                }}
              >
                <RefreshCw size={17} />
                Retry
              </button>
            </div>
          )}

          {/* Loading */}
          {loading ? (

            <div className="loading">
              <LoaderCircle size={32} className="spin" />
              <p>Loading tasks...</p>
            </div>

          ) : tasks.length === 0 ? (

            <div className="empty-state">
              <CheckCircle size={40} />
              <h3>No Tasks Found</h3>

              <p>
                {search || status !== "All"
                  ? "Try changing your search or filter."
                  : "Start by adding your first task!"}
              </p>
            </div>

          ) : (

            tasks.map((task) => (

              <div className="task-card" key={task._id}>

                <div className="task-details">

                  <h3>{task.title}</h3>

                  <p>{task.description}</p>

                  <div className="task-meta">

                    <span className={`status ${task.status}`}>
                      {task.status}
                    </span>

                    <span className={`priority ${task.priority}`}>
                      <Flag size={14} />
                      {task.priority || "Medium"}
                    </span>

                    {task.dueDate && (
                      <span className="due-date">
                        <CalendarDays size={14} />
                        {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    )}

                  </div>
                </div>

                <div className="actions">

                  <button
                    className="complete-btn"
                    onClick={() => editTask(task)}
                    title="Edit Task"
                  >
                    <Pencil size={19} />
                  </button>

                  <button
                    className="complete-btn"
                    onClick={() =>
                      updateTask(task._id, task.status)
                    }
                    title="Change completion status"
                  >
                    <CheckCircle size={19} />
                  </button>

                  <button
                    className="delete-btn"
                    onClick={() => deleteTask(task._id)}
                    title="Delete Task"
                  >
                    <Trash2 size={19} />
                  </button>

                </div>
              </div>

            ))

          )}

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="pagination">

              <button
                onClick={() => setCurrentPage(currentPage - 1)}
                disabled={currentPage === 1}
              >
                <ChevronLeft size={18} />
                Previous
              </button>

              <span>
                Page {currentPage} of {totalPages}
              </span>

              <button
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Next
                <ChevronRight size={18} />
              </button>

            </div>
          )}

        </section>
      </main>
    </div>
  );
}

export default App;
