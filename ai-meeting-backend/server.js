// ──────────────────────────────────────────────────────────────────────────────
// server.js
// Express app + Socket.io signaling server for WebRTC
// ──────────────────────────────────────────────────────────────────────────────

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const http = require("http");         // ← needed so Socket.io can share the port
const { Server } = require("socket.io");
require("dotenv").config();

const connectDB = require("./config/db");
const meetingRoutes = require("./routes/meetingroutes");
const taskRoutes = require("./routes/taskroutes");
const dashboardRoutes = require("./routes/dashboardroutes");
const audioRoutes = require("./routes/audioroutes");
const roomRoutes = require("./routes/roomroutes");
const scheduleRoutes = require("./routes/scheduleroutes");
const { initReminderService } = require("./services/reminderService");


const app = express();

// ── 1. Create an HTTP server that wraps Express ────────────────────────────────
//    Socket.io NEEDS the raw http.Server, not the Express app directly.
const httpServer = http.createServer(app);

// ── 2. Attach Socket.io to that HTTP server ────────────────────────────────────
const io = new Server(httpServer, {
  cors: {
    origin: "*",          // allow any origin (tighten in production)
    methods: ["GET", "POST"],
  },
});

// ── 3. Connect DB ──────────────────────────────────────────────────────────────
connectDB().then(() => {
  // Start reminder cron only after DB is connected
  initReminderService();
});

// Ensure temp upload directory exists
if (!fs.existsSync("uploads")) fs.mkdirSync("uploads");

// ── 4. Express middleware ──────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: "50mb" }));

// ── 5. REST routes ────────────────────────────────────────────────────────────
app.use("/api/meetings", meetingRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/audio", audioRoutes);
app.use("/api/room", roomRoutes);
app.use("/api/schedule", scheduleRoutes);


app.get("/", (req, res) => res.send("AI Meeting Backend Running..."));

const errorHandler = require("./middleware/errormiddleware");
app.use(errorHandler);

// ── 6. Socket.io Signaling Logic ───────────────────────────────────────────────
//
//  The server acts as a post-office: it never looks inside messages, it just
//  delivers them to the right peer.  All heavy lifting happens in the browsers.
//
//  Room lifecycle:
//    User A joins → waits ("Waiting for peer…")
//    User B joins → server tells A there is now a second user (user-joined)
//    A creates an offer → server forwards it to B
//    B creates an answer → server forwards it to A
//    Both sides exchange ICE candidates → server forwards each one
//    Either side disconnects → server tells the remaining peer

io.on("connection", (socket) => {
  console.log(`[Socket.io] new connection: ${socket.id}`);

  // ── Event: join-room ──────────────────────────────────────────────────────
  //  Client sends: { roomId, userId }
  //  Server action: put socket in the named room; if room already has one
  //                 member, notify them that a second user arrived.
  socket.on("join-room", ({ roomId, userId }) => {
    socket.join(roomId);
    // Track which rooms this socket has joined so disconnect can notify the right room
    socket.data.joinedRooms = socket.data.joinedRooms || new Set();
    socket.data.joinedRooms.add(roomId);
    console.log(`[Socket.io] ${userId} joined room ${roomId}`);

    // Broadcast to everyone ELSE in this room (i.e. the first user, if present)
    socket.to(roomId).emit("user-joined", { userId });
  });

  // ── Event: offer ──────────────────────────────────────────────────────────
  //  Client sends: { roomId, offer }   (offer = RTCSessionDescription)
  //  Server action: forward the offer to the other peer in the room
  socket.on("offer", ({ roomId, offer }) => {
    console.log(`[Socket.io] forwarding offer in room ${roomId}`);
    socket.to(roomId).emit("offer", { offer });
  });

  // ── Event: answer ─────────────────────────────────────────────────────────
  //  Client sends: { roomId, answer }  (answer = RTCSessionDescription)
  //  Server action: forward the answer back to the offerer
  socket.on("answer", ({ roomId, answer }) => {
    console.log(`[Socket.io] forwarding answer in room ${roomId}`);
    socket.to(roomId).emit("answer", { answer });
  });

  // ── Event: ice-candidate ──────────────────────────────────────────────────
  //  Client sends: { roomId, candidate }  (ICE candidate object)
  //  Server action: forward the candidate to the peer so it can add it
  socket.on("ice-candidate", ({ roomId, candidate }) => {
    socket.to(roomId).emit("ice-candidate", { candidate });
  });

  // ── Event: chat-message (Phase 3) ─────────────────────────────────────────
  //  Client sends: { roomId, message: { sender, text, timestamp } }
  //  Server action: forward to every other socket in that room.
  //  Room isolation: socket.to(roomId).emit() only delivers to sockets that
  //  joined this room via socket.join(roomId) — other rooms never see it.
  socket.on("chat-message", ({ roomId, message }) => {
    socket.to(roomId).emit("chat-message", message);
  });

  // ── Event: reaction (Phase 4) ─────────────────────────────────────────────
  //  Client sends: { roomId, emoji }  (e.g. "👍")
  //  Server action: forward the emoji to the other peer in the room.
  socket.on("reaction", ({ roomId, emoji }) => {
    socket.to(roomId).emit("reaction", { emoji });
  });

  // ── Event: disconnect ─────────────────────────────────────────────────────
  //  Fires automatically when a browser tab closes or the user navigates away.
  //  We tell every room this socket was in that this user left.
  socket.on("disconnect", () => {
    console.log(`[Socket.io] disconnected: ${socket.id}`);
    // Notify only the rooms this socket was in (not every socket globally)
    const rooms = socket.data.joinedRooms || new Set();
    rooms.forEach((roomId) => {
      socket.to(roomId).emit("user-disconnected", { socketId: socket.id });
    });
  });
});

// ── 7. Start server (listen on httpServer, NOT app) ───────────────────────────
const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);

  // Self-ping every 14 minutes to prevent Render free tier from sleeping
  if (process.env.NODE_ENV === "production" && process.env.RENDER_EXTERNAL_URL) {
    const https = require("https");
    setInterval(() => {
      https.get(process.env.RENDER_EXTERNAL_URL, (res) => {
        console.log(`[Keep-alive] ping → ${res.statusCode}`);
      }).on("error", (e) => console.warn("[Keep-alive] ping failed:", e.message));
    }, 14 * 60 * 1000);
  }
});