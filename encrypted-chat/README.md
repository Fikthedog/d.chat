# Encrypted Chat Application

A secure, end-to-end encrypted chat application with a Node.js backend and a Vanilla JS frontend.

## 🌟 Features
- **End-to-End Encryption**: RSA-2048 + AES-256-GCM.
- **Authentication**: Secure Login/Register with bcrypt password hashing.
- **Admin Dashboard**: Manage users, kick/ban functionality.
- **Deployment**: Docker-ready Backend, Static Frontend.

---

## ☁️ Free Deployment Guide

You can run this entirely for free using **Render** (Backend) and **GitHub Pages** (Frontend).

### Phase 1: Deploy Backend (Render)
1.  **Push this code to GitHub**.
    - Create a new repository on GitHub.
    - Push this `encrypted-chat` folder to it.
2.  **Sign up for [Render.com](https://render.com/)**.
3.  **Create a New Web Service**:
    - Click "New +" -> "Web Service".
    - Connect your GitHub repository.
    - Select the repo you just pushed.
4.  **Configure**:
    - **Runtime**: Docker
    - **Root Directory**: `backend` (Important!)
    - **Free Tier**: Yes
5.  **Deploy**:
    - Click "Create Web Service".
    - Wait for it to build. Once done, copy the **Service URL** (e.g., `https://my-chat-app.onrender.com`).
    - *Note: On the free tier, the database is ephemeral. If the server restarts after inactivity, registered users may be reset.*

### Phase 2: Deploy Frontend (GitHub Pages)
1.  Go to your GitHub Repository settings.
2.  **Pages** (on the left sidebar).
3.  **Build and deployment**:
    - Source: `Deploy from a branch`
    - Branch: `main` (or master)
    - Folder: `/frontend` (Select the frontend folder!)
4.  Save.
5.  Visit your new website URL.

### Phase 3: Connect Them
1.  Open your **Frontend Website**.
2.  Enter the **Render Backend URL** (from Phase 1) in the "Server URL" box.
    - *Example*: `https://my-chat-app.onrender.com`
3.  Register a new account and chat!

---

## 🛠️ Local Development

### Prerequisites
- Node.js & npm
- (Optional) Docker

### 1. Backend
```bash
cd backend
npm install
node server.js
```
*Runs on port 3000.*

### 2. Frontend
Just open `frontend/index.html` in your browser.
*Or run a local server:*
```bash
npx serve frontend
```

## 🔑 Admin Access
- **Username**: `admin`
- **Password**: `Lanskroun`
