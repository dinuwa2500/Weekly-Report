# Weekly Report Generator & Team Dashboard 📊

Welcome to the **Weekly Report Generator & Team Dashboard**! This repository is organized as a monorepo containing a decoupled Node.js/Express backend and a Next.js frontend.

Follow the instructions below to configure the database, install dependencies, and run both the backend and frontend services.

---

## Table of Contents
1. [Installing Dependencies](#1-installing-dependencies)
2. [Database Setup & Seeding](#2-database-setup--seeding)
3. [Running the Backend](#3-running-the-backend)
4. [Running the Frontend](#4-running-the-frontend)
5. [Pre-configured Test Users](#5-pre-configured-test-users)

---

## 1. Installing Dependencies

Since the project separates concerns into `backend` and `frontend` folders, dependencies must be installed in both workspaces.

### Backend Dependencies
Navigate to the `backend` directory and install the packages:
```bash
cd backend
npm install
```

### Frontend Dependencies
Navigate to the `frontend` directory and install the packages:
```bash
cd frontend
npm install
```

---

## 2. Database Setup & Seeding

This project requires **MongoDB** as its primary database via Mongoose ORM. You can use either a local MongoDB Community Server instance or a cloud-hosted MongoDB Atlas cluster.

### Step A: Configure Environment Variables
1. Navigate to the `backend/` folder.
2. Copy `.env.example` to create `.env`:
   ```bash
   cp .env.example .env
   ```
3. Open `backend/.env` and update the connection URI with your own MongoDB connection string.
   
   > [!IMPORTANT]
   > Replace the `MONGO_URI` value with your actual MongoDB connection string.
   > If you are also using the verification script (`verify-api.js`), configure `MONGODB_URI` with the same value.

   **Example Configuration:**
   ```env
   # Local MongoDB Setup
   MONGO_URI=mongodb://127.0.0.1:27017/weekly-report-generator
   MONGODB_URI=mongodb://127.0.0.1:27017/weekly-report-generator

   # Cloud MongoDB Setup (Atlas Cluster)
   # MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/report?retryWrites=true&w=majority
   ```

4. Verify that other required environment variables are set correctly:
   ```env
   PORT=5000
   NODE_ENV=development
   JWT_SECRET=your_super_secret_jwt_key
   JWT_EXPIRES_IN=7d
   ```

## 3. Running the Backend

Once backend dependencies are installed and the database is configured and seeded:

### Development Mode (with Hot-Reloading)
Run the backend with auto-restart on changes:
```bash
cd backend
npm run dev
```

### Production Mode
Start the production server:
```bash
cd backend
npm run start
```

The backend server runs by default at **`http://localhost:5000`**.

---

## 4. Running the Frontend

The frontend is a Next.js 14+ application using the App Router and Tailwind CSS.

### Step A: Start the Next.js Development Server
```bash
cd frontend
npm run dev
```

The server will build and initialize the pages.

### Step B: Access the Dashboard UI
Open your browser and navigate to:
👉 **`http://localhost:3000`**

*(Note: The frontend connects to the backend at `http://localhost:5000/api` by default. If your backend is running on a different port or host, you can configure the `NEXT_PUBLIC_API_URL` environment variable.)*

---

## 5. Pre-configured Test Users

After seeding the database, you can log in to the dashboard immediately using the following accounts:

| Name | Role | Email | Password | Details |
|---|---|---|---|---|
| **Manager Dinuwa** | Manager | `manager@weekly.com` | `password123` | Full analytics access & team summaries dashboard. |
| **Alice Johnson** | Team Member | `alice@weekly.com` | `password123` | Working on Project Alpha. High morale status. |
| **Bob Smith** | Team Member | `bob@weekly.com` | `password123` | Working on Project Alpha. Flagged with burnout warning (52 hrs). |
| **Charlie Brown** | Team Member | `charlie@weekly.com` | `password123` | Working on Project Beta. Normal hours, high morale. |
| **Diana Prince** | Team Member | `diana@weekly.com` | `password123` | Working on Marketing Web. Flagged with low hours warning & external blockers. |

---
