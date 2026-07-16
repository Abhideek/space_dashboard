/**
 * backend/src/socket/mlSocketLoop.js
 *
 * Periodic Socket.io broadcast loop for ML predictions.
 * Add this to your existing socketHandler.js.
 *
 * HOW TO ADD TO socketHandler.js:
 *   1. At the top, add:
 *        const { startMLLoop } = require("./mlSocketLoop");
 *   2. Inside initSocket(), after the collision loop, add:
 *        startMLLoop(io);
 */

const mlService  = require("../services/mlService");
const Satellite  = require("../models/Satellite");
const logger     = require("../utils/logger");

// Broadcast ML collision predictions every 60 seconds
const ML_COLLISION_INTERVAL_MS = 60_000;

// Broadcast trajectory prediction every 30 seconds for primary satellite
const ML_TRAJECTORY_INTERVAL_MS = 30_000;

const startMLLoop = (io) => {
  // ── ML Collision broadcast ────────────────────────
  const collisionLoop = setInterval(async () => {
    try {
      const satellites = await Satellite.find({ status: "Active" }).lean();
      if (satellites.length < 2) return;

      const mlObjects = satellites.slice(0, 5).map(mlService.satelliteToMLInput);
      const result    = await mlService.analyseCollisions(mlObjects, 1080, 300);

      if (result?.data) {
        // Emit to all clients in "collisions" room
        io.to("collisions").emit("ml:collision_update", {
          source:    "ml_physics",
          timestamp: new Date(),
          ...result.data,
        });

        const highRisk = (result.data.conjunctions || [])
          .filter(c => c.risk_level === "HIGH" || c.risk_level === "CRITICAL");

        if (highRisk.length > 0) {
          highRisk.forEach(c => {
            io.to("alerts").emit("alert:new", {
              alertId:  `ML-SOCK-${Date.now()}`,
              title:    `ML Prediction: ${c.risk_level} Collision Risk`,
              message:  `${c.object_a} ↔ ${c.object_b} | ${c.miss_distance_km} km | TCA ${c.tca_minutes} min`,
              severity: c.risk_level,
              category: "Collision",
              source:   "ml_service",
            });
          });
        }

        logger.info(`ML collision broadcast: ${result.data.conjunctions?.length || 0} conjunctions`);
      }
    } catch (err) {
      logger.error(`ML collision loop error: ${err.message}`);
    }
  }, ML_COLLISION_INTERVAL_MS);

  // ── ML Trajectory broadcast ───────────────────────
  const trajectoryLoop = setInterval(async () => {
    try {
      const sat = await Satellite.findOne({ status: "Active" }).lean();
      if (!sat) return;

      const mlInput = mlService.satelliteToMLInput(sat);
      const result  = await mlService.predictTrajectory({ ...mlInput, steps: 180, dt: 10 });

      if (result?.data) {
        io.emit("ml:trajectory_update", {
          satellite: sat.satelliteId,
          timestamp: new Date(),
          trajectory: result.data.trajectory,
          duration_hours: result.data.duration_hours,
        });

        logger.info(`ML trajectory broadcast: ${sat.satelliteId} — ${result.data.n_points} points`);
      }
    } catch (err) {
      logger.error(`ML trajectory loop error: ${err.message}`);
    }
  }, ML_TRAJECTORY_INTERVAL_MS);

  logger.info("✅ ML Socket.io loops started");

  return { collisionLoop, trajectoryLoop };
};

module.exports = { startMLLoop };