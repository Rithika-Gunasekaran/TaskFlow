# TaskFlow – Smart Task Manager

A full-stack task management application built using the MERN stack as part of my Full Stack Development Internship.

## Features

- Create, edit and delete tasks
- Search tasks by title
- Filter tasks by status
- Sort tasks by priority and due date
- Set task priority (Low, Medium, High)
- Set task due dates
- Dashboard with task statistics
- Pagination
- Loading and error handling
- Responsive user interface
- Backend validation and data sanitization

## Application Preview

![TaskFlow Dashboard](screenshots/dashboard.png)

## Technologies Used

**Frontend**
- React.js
- CSS
- Axios
- Lucide React
- Vite

**Backend**
- Node.js
- Express.js
- MongoDB
- Mongoose

## Project Structure

```text
TaskFlow/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── api.js
│   └── package.json
│
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd TaskFlow
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder:

```env
MONGO_URI=YOUR_MONGODB_CONNECTION_STRING
PORT=5000
```

Start the backend:

```bash
npm run dev
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173/` in your browser.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/tasks` | Get all tasks |
| GET | `/api/tasks/stats` | Get dashboard statistics |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/:id` | Update a task |
| DELETE | `/api/tasks/:id` | Delete a task |

## Developer

**Project:** TaskFlow – Smart Task Manager

**Internship:** Full Stack Development – Codec Technologies