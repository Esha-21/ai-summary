const mongoose = require("mongoose");
const dns = require("dns");

// Force Node.js to use public DNS servers (Google 8.8.8.8 / Cloudflare 1.1.1.1)
// Fixes querySrv ECONNREFUSED on Windows local networks where SRV lookups fail
try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch (e) {
  // fallback gracefully if DNS override fails
}

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected Successfully");
  } catch (error) {
    console.error("MongoDB Connection Failed:", error.message);
    console.warn("👉 Troubleshooting querySrv / ECONNREFUSED errors:");
    console.warn("  1. Check MongoDB Atlas -> Network Access: Add IP Address -> '0.0.0.0/0' (Allow Access from Anywhere).");
    console.warn("  2. Check firewall or VPN blocking port 27017 / DNS SRV queries.");
  }
};

module.exports = connectDB;