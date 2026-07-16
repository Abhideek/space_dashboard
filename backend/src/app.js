/**
 * src/app.js
 * Configures Express: security headers, CORS, logging,
 * rate-limiting, JSON parsing, all API routes, and the
 * global error handler.
 */

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");

const satelliteRoutes  = require("./routes/satelliteRoutes");
const debrisRoutes     = require("./routes/debrisRoutes");
const alertRoutes      = require("./routes/alertRoutes");
const telemetryRoutes  = require("./routes/telemetryRoutes");
const collisionRoutes  = require("./routes/collisionRoutes");
const mlRoutes         = require("./routes/mlRoutes");  
const errorHandler     = require("./middleware/errorHandler");
const logger           = require("./utils/logger");

const app = express();

// ── Security ──────────────────────────────────────────
app.use(helmet());                   // Sets secure HTTP headers
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  credentials: true,
}));

// ── Rate Limiting ─────────────────────────────────────
const limiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 min
  max:      Number(process.env.RATE_LIMIT_MAX)        || 200,
  message:  { success: false, message: "Too many requests — please try again later." },
  standardHeaders: true,
  legacyHeaders:   false,
});
app.use("/api", limiter);

// ── Request Logging ───────────────────────────────────
app.use(morgan("combined", {
  stream: { write: (msg) => logger.http(msg.trim()) },
}));

// ── Body Parsing ──────────────────────────────────────
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// ── Health Check ──────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({ status: "ok", uptime: process.uptime(), timestamp: new Date() });
});

// ── API Routes ────────────────────────────────────────
app.use("/api/satellites",  satelliteRoutes);
app.use("/api/debris",      debrisRoutes);
app.use("/api/alerts",      alertRoutes);
app.use("/api/telemetry",   telemetryRoutes);
app.use("/api/collisions",  collisionRoutes);
app.use("/api/ml",          mlRoutes);

// ── 404 Handler ───────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ── Global Error Handler ──────────────────────────────
app.use(errorHandler);

module.exports = app;