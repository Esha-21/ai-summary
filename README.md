# AI Meeting Summarization & Video Conferencing Platform

An AI-powered video conferencing platform that enables users to conduct online meetings, communicate in real time, record discussions, and automatically generate meeting summaries with key insights.

The platform combines real-time communication technologies with AI-powered speech recognition and natural language processing to reduce manual note-taking and improve meeting productivity.

## Key Features

- **Real-Time Video Conferencing:** Peer-to-peer audio and video communication using WebRTC.
- **Live Chat:** Real-time messaging between meeting participants.
- **Screen Sharing:** Share your screen during online meetings.
- **Meeting Recording:** Record meeting sessions for future reference.
- **AI-Powered Transcription:** Convert meeting audio into text using Whisper Speech-to-Text.
- **Automatic Meeting Summarization:** Generate concise meeting summaries using AI.
- **Risk Analysis Dashboard:** Identify important discussion points and potential risks.
- **Meeting Scheduling:** Schedule meetings and manage invitations through email.
- **User-Friendly Interface:** Responsive and interactive meeting experience.

##  Tech Stack

**Frontend**
- React.js
- Vite
- Tailwind CSS

**Backend**
- Node.js
- Express.js
- MongoDB

**Real-Time Communication**
- WebRTC
- Socket.IO

**AI & NLP**
- OpenAI Whisper (Speech-to-Text)
- Groq API
- NLP Transformers

## 🏗️ System Architecture

1. Users join meetings through the web application.
2. WebRTC enables real-time audio and video communication.
3. Socket.IO manages real-time events and messaging.
4. Meeting audio is processed using Whisper for speech-to-text transcription.
5. AI services process the transcript to generate meeting summaries.
6. Important insights and potential risks are presented through the dashboard.

## 📂 Project Structure

```text
AI-Meeting-Summarization/
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── routes/
│   ├── controllers/
│   ├── models/
│   ├── package.json
│   └── server.js
│
└── README.md
```

*Adjust the folder structure to match your actual repository.*

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd AI-Meeting-Summarization
```

### 2. Install Frontend Dependencies

```bash
cd frontend
npm install
npm run dev
```

### 3. Install Backend Dependencies

Open another terminal:

```bash
cd backend
npm install
npm start
```

Configure the required MongoDB connection, API credentials, and frontend/backend URLs using environment variables as required by your project.

## 🌐 Live Demo

**Frontend:** https://ai-meeting-frontend.vercel.app/

**Backend:** https://ai-meeting-backend-nfyo.onrender.com/

## 🎯 Project Impact

- Reduced manual meeting note-taking by approximately **80%**.
- Automated meeting transcription and summarization.
- Improved accessibility of meeting information.
- Helped identify important discussion points and potential risks.

## 👩‍💻 Developer

**Esha Dillikar**

MCA Graduate | AI/ML & Software Development

- **GitHub:** https://github.com/Esha-21
- **Portfolio:** https://esha-21-github-io.vercel.app/

---

*Built to make meetings smarter, more productive, and AI-powered.*
