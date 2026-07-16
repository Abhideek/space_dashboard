/**
 * server.js
 * Entry point — creates HTTP server, mounts Express app,
 * initialises Socket.io, and connects to MongoDB.
 */

require("dotenv").config();
const http = require("http");
const app = require("./src/app");
const connectDB = require("./src/config/db");
const initSocket = require("./src/socket/socketHandler");
const logger = require("./src/utils/logger");

const PORT = process.env.PORT || 5000;

// ── Bootstrap ─────────────────────────────────────────
(async () => {
  // 1. Connect to MongoDB
  await connectDB();

  // 2. Wrap Express in an HTTP server so Socket.io can share it
  const httpServer = http.createServer(app);

  // 3. Attach Socket.io to the same HTTP server
  initSocket(httpServer);

  // 4. Start listening
  httpServer.listen(PORT, () => {
    logger.info(`🚀 Server running on http://localhost:${PORT} [${process.env.NODE_ENV}]`);
  });

  // 5. Graceful shutdown
  process.on("SIGTERM", () => {
    logger.info("SIGTERM received — shutting down gracefully");
    httpServer.close(() => process.exit(0));
  });
})();