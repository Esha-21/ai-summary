// ──────────────────────────────────────────────────────────────────────────────
// server.js
// Express app + Socket.io signaling server for WebRTC
// ──────────────────────────────────────────────────────────────────────────────

const dns = require("dns");
try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch (e) {}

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

// ── 6. Socket.io Signaling Logic ───────────────────────────────────────────
//
//  Participant tracking:
//    roomParticipants: Map<roomId, Map<socketId, { id, name, email }>>
//    Updated on every join and disconnect; full roster broadcast to all sockets.
//
//  TURN Server support:
//    Set TURN_URL, TURN_USER, TURN_PASS in .env to enable TURN relay.
//    The frontend reads VITE_TURN_URL, VITE_TURN_USER, VITE_TURN_PASS.
//    Without TURN, connections over symmetric NAT / mobile data may fail.
//
//  Room lifecycle:
//    User A joins → registered in roster, waits ("Waiting for peer…")
//    User B joins → server tells A about B (user-joined with name)
//    A creates offer → server forwards it to B
//    B creates answer → server forwards it to A
//    Both sides exchange ICE candidates → server forwards each one
//    Either side disconnects → roster updated, remaining peers notified

// In-memory store: roomId → Map(socketId → { id, name, email })
const roomParticipants = new Map();

/** Returns the participants list for a room as a plain array (safe, never undefined). */
function getRoomList(roomId) {
  if (!roomParticipants.has(roomId)) return [];
  return Array.from(roomParticipants.get(roomId).values());
}

io.on("connection", (socket) => {
  console.log(`[Socket.io] new connection: ${socket.id}`);

  // ── Event: join-room ──────────────────────────────────────────────────────
  //  Client sends: { roomId, userId, name, email }
  //  name  – display name entered on the join page (shown on video tile)
  //  email – stored in roster but not broadcast to other peers directly
  //
  //  Actions:
  //  1. Join the Socket.io room for signaling isolation
  //  2. Register participant in the in-memory roster
  //  3. Emit "user-joined" to existing peers (includes joiner's name for label)
  //  4. Broadcast "participant-list" to ALL sockets in the room
  socket.on("join-room", ({ roomId, userId, name = "Guest", email = "" }) => {
    socket.join(roomId);

    // Track which rooms this socket joined (for disconnect cleanup)
    socket.data.joinedRooms = socket.data.joinedRooms || new Set();
    socket.data.joinedRooms.add(roomId);
    socket.data.participantName = name;
    socket.data.participantEmail = email;

    console.log(`[Socket.io] "${name}" (${socket.id}) joined room ${roomId}`);

    // Register in roster
    if (!roomParticipants.has(roomId)) roomParticipants.set(roomId, new Map());
    roomParticipants.get(roomId).set(socket.id, { id: socket.id, name, email });

    // Tell existing peers a new user arrived — include name for video label
    socket.to(roomId).emit("user-joined", { userId, name });

    // Broadcast updated full roster to everyone in the room (including joiner)
    io.to(roomId).emit("participant-list", { participants: getRoomList(roomId) });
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
  socket.on("chat-message", ({ roomId, message }) => {
    socket.to(roomId).emit("chat-message", message);
  });

  // ── Event: reaction (Phase 4) ─────────────────────────────────────────────
  //  Client sends: { roomId, emoji }  (e.g. "")
  //  Server action: forward the emoji to the other peer in the room.
  socket.on("reaction", ({ roomId, emoji }) => {
    socket.to(roomId).emit("reaction", { emoji });
  });

  // ── Event: disconnect ─────────────────────────────────────────────────────
  //  Fires when a browser tab closes or the user navigates away.
  //  Cleans up participant roster and notifies remaining peers.
  socket.on("disconnect", () => {
    console.log(`[Socket.io] disconnected: "${socket.data.participantName || "unknown"}" (${socket.id})`);

    const rooms = socket.data.joinedRooms || new Set();
    rooms.forEach((roomId) => {
      // Remove from roster
      if (roomParticipants.has(roomId)) {
        roomParticipants.get(roomId).delete(socket.id);
        if (roomParticipants.get(roomId).size === 0) {
          roomParticipants.delete(roomId); // free memory for empty rooms
        }
      }

      // Notify remaining peers that this socket left
      socket.to(roomId).emit("user-disconnected", { socketId: socket.id });

      // Broadcast updated roster to remaining peers
      io.to(roomId).emit("participant-list", { participants: getRoomList(roomId) });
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
        console.log(`[Keep-alive] ping -> ${res.statusCode}`);
      }).on("error", (e) => console.warn("[Keep-alive] ping failed:", e.message));
    }, 14 * 60 * 1000);
  }
});
