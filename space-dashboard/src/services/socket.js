/**
 * src/services/socket.js
 * Creates and exports a single shared Socket.io client instance.
 * Import this wherever you need real-time data.
 */

import { io } from "socket.io-client";

// Connect to the backend via the Vite proxy
// The proxy forwards /socket.io → http://localhost:5001
const socket = io("/", {
  path: "/socket.io",
  transports: ["websocket", "polling"],
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 2000,
});

socket.on("connect",         () => console.log("✅ Socket connected:", socket.id));
socket.on("disconnect",      (r) => console.log("⚠️ Socket disconnected:", r));
socket.on("connect_error",   (e) => console.error("❌ Socket error:", e.message));

export default socket;