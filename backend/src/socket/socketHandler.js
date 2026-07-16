/**
 * src/socket/socketHandler.js
 *
 * Sets up Socket.io on the shared HTTP server.
 *
 * ROOMS:
 *   "telemetry"   — live satellite position & metric ticks
 *   "alerts"      — new / updated alert broadcasts
 *   "collisions"  — conjunction analysis results
 *
 * CLIENT → SERVER EVENTS:
 *   "subscribe:satellite"   { satelliteId }   — join per-satellite room
 *   "unsubscribe:satellite" { satelliteId }
 *   "acknowledge:alert"     { alertId }
 *   "request:telemetry"     { satelliteId }   — one-shot current snapshot
 *
 * SERVER → CLIENT EVENTS:
 *   "telemetry:tick"        — periodic bulk telemetry update
 *   "satellite:update"      — individual satellite position changed
 *   "alert:new"             — new alert raised
 *   "alert:acknowledged"    — alert ack'd
 *   "collision:update"      — updated conjunction list
 *   "system:stats"          — periodic fleet-wide KPI snapshot
 */

const { Server }    = require("socket.io");
const Satellite     = require("../models/Satellite");
const alertService  = require("../services/alertService");
const collisionService = require("../services/collisionService");
const logger        = require("../utils/logger");
const { startMLLoop } = require("./mlSocketLoop");

// ── Telemetry simulation helpers ───────────────────────
const jitter    = (base, pct = 0.01) => +(base * (1 + (Math.random() - 0.5) * 2 * pct)).toFixed(4);
const clamp     = (v, min, max)       => Math.min(Math.max(v, min), max);

/**
 * Generate a simulated telemetry tick for one satellite.
 * In production, replace this with real propagator data.
 */
const simulateTelemetry = (sat) => ({
  satelliteId: sat.satelliteId,
  position: {
    latitude:  clamp(jitter(sat.position.latitude,  0.005), -90,  90),
    longitude: jitter(sat.position.longitude, 0.005) % 180,
    altitude:  clamp(jitter(sat.position.altitude,  0.002), 200, 2000),
  },
  velocity:             jitter(sat.orbit.velocity, 0.005),
  collisionProbability: clamp(Math.random() * 20, 0, 100),
  health: {
    overall: clamp(jitter(sat.health.overall, 0.001), 0, 100),
    power:   clamp(jitter(sat.health.power,   0.001), 0, 100),
  },
  signal:    jitter(sat.signal || -88, 0.01),
  fuelLevel: clamp(jitter(sat.fuelLevel || 80, 0.0005), 0, 100),
  timestamp: new Date(),
});

const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin:      process.env.CLIENT_ORIGIN || "http://localhost:5173",
      methods:     ["GET", "POST"],
      credentials: true,
    },
    // Ping every 25s; disconnect after 60s with no response
    pingTimeout:  60000,
    pingInterval: 25000,
  });

  // ── Connection handler ──────────────────────────────
  io.on("connection", (socket) => {
    logger.info(`Socket connected: ${socket.id}`);

    // Auto-join global rooms
    socket.join("telemetry");
    socket.join("alerts");
    socket.join("collisions");

    // ── Client → Server events ────────────────────────

    // Subscribe to a specific satellite's room for targeted updates
    socket.on("subscribe:satellite", ({ satelliteId }) => {
      if (!satelliteId) return;
      socket.join(`sat:${satelliteId.toUpperCase()}`);
      logger.info(`${socket.id} subscribed to sat:${satelliteId}`);
    });

    socket.on("unsubscribe:satellite", ({ satelliteId }) => {
      if (!satelliteId) return;
      socket.leave(`sat:${satelliteId.toUpperCase()}`);
    });

    // Client requests a one-shot telemetry snapshot
    socket.on("request:telemetry", async ({ satelliteId }) => {
      try {
        const sat = await Satellite.findOne({ satelliteId: satelliteId?.toUpperCase() }).lean();
        if (sat) socket.emit("satellite:update", simulateTelemetry(sat));
      } catch (err) {
        logger.error(`request:telemetry error: ${err.message}`);
      }
    });

    // Client acknowledges an alert via socket (mirrors REST PATCH)
    socket.on("acknowledge:alert", async ({ alertId, username }) => {
      try {
        const alert = await alertService.acknowledgeAlert(alertId, username || "anonymous");
        io.to("alerts").emit("alert:acknowledged", { alertId, acknowledgedBy: username });
        logger.info(`Alert ${alertId} ack'd via socket by ${username}`);
      } catch (err) {
        socket.emit("error", { message: err.message });
      }
    });

    socket.on("disconnect", (reason) => {
      logger.info(`Socket disconnected: ${socket.id} — ${reason}`);
    });

    socket.on("error", (err) => {
      logger.error(`Socket error [${socket.id}]: ${err.message}`);
    });
  });

  // ── Telemetry broadcast loop ────────────────────────
  const TELEMETRY_MS = Number(process.env.TELEMETRY_INTERVAL_MS) || 3000;

  const telemetryLoop = setInterval(async () => {
    try {
      const satellites = await Satellite.find({ status: "Active" }).lean();
      if (satellites.length === 0) return;

      const ticks = satellites.map(simulateTelemetry);

      // Broadcast bulk update to all clients in "telemetry" room
      io.to("telemetry").emit("telemetry:tick", {
        timestamp: new Date(),
        satellites: ticks,
      });

      // Also emit per-satellite targeted updates
      ticks.forEach((tick) => {
        io.to(`sat:${tick.satelliteId}`).emit("satellite:update", tick);
      });
    } catch (err) {
      logger.error(`Telemetry loop error: ${err.message}`);
    }
  }, TELEMETRY_MS);

  // ── System stats broadcast (every 15s) ─────────────
  const statsLoop = setInterval(async () => {
    try {
      const [satCount, debrisCount, unackedAlerts] = await Promise.all([
        require("../models/Satellite").countDocuments({ status: "Active" }),
        require("../models/Debris").countDocuments(),
        require("../models/Alert").countDocuments({ acknowledged: false, resolved: false }),
      ]);

      io.emit("system:stats", {
        activeSatellites: satCount,
        debrisTracked:    debrisCount,
        unackedAlerts,
        timestamp:        new Date(),
      });
    } catch (err) {
      logger.error(`Stats loop error: ${err.message}`);
    }
  }, 15000);

  // ── Collision analysis broadcast (every 30s) ───────
  const collisionLoop = setInterval(async () => {
    try {
      const predictions = await collisionService.getCollisionPredictions();
      const high        = predictions.filter((p) => p.severity === "High");

      io.to("collisions").emit("collision:update", {
        timestamp:   new Date(),
        total:       predictions.length,
        highRisk:    high.length,
        predictions: predictions.slice(0, 10), // top 10 only
      });

      // Auto-raise alerts for high-risk conjunctions
      if (high.length > 0) {
        const newAlerts = await collisionService.raiseConjunctionAlerts();
        newAlerts.forEach((alert) => {
          io.to("alerts").emit("alert:new", alert);
        });
      }
    } catch (err) {
      logger.error(`Collision loop error: ${err.message}`);
    }
  }, 30000);

  // Clean up intervals on server shutdown
  httpServer.on("close", () => {
    clearInterval(telemetryLoop);
    clearInterval(statsLoop);
    clearInterval(collisionLoop);
    logger.info("Socket.io intervals cleared");
  });

  startMLLoop(io);
  logger.info("✅ Socket.io initialised");
  return io;
};

module.exports = initSocket;