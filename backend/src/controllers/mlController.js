/**
 * backend/src/controllers/mlController.js
 *
 * Handles HTTP requests for ML-powered endpoints.
 * Calls mlService, persists results to MongoDB, and
 * broadcasts updates via Socket.io.
 */

const mlService  = require("../services/mlService");
const Satellite  = require("../models/Satellite");
const Alert      = require("../models/Alert");
const logger     = require("../utils/logger");
const { v4: uuidv4 } = require("uuid");

/** GET /api/ml/health — proxy Python health check */
const getMLHealth = async (req, res, next) => {
  try {
    const health = await mlService.checkHealth();
    if (!health) {
      return res.status(503).json({
        success: false,
        message: "ML service unreachable",
        hint: "Start it with: cd ml_service && python app.py",
      });
    }
    res.json({ success: true, data: health });
  } catch (err) { next(err); }
};

/** POST /api/ml/trajectory — predict trajectory for a satellite */
const predictTrajectory = async (req, res, next) => {
  try {
    const { satelliteId, steps = 540, dt = 10 } = req.body;

    // Load satellite from DB
    const sat = await Satellite.findOne({
      satelliteId: satelliteId?.toUpperCase()
    }).lean();
    if (!sat) {
      return res.status(404).json({ success: false, message: "Satellite not found" });
    }

    const mlInput = mlService.satelliteToMLInput(sat);
    const result  = await mlService.predictTrajectory({ ...mlInput, steps, dt });

    if (!result) {
      return res.status(503).json({
        success: false,
        message: "ML service unavailable — using last known position",
      });
    }

    res.json({
      success: true,
      data: {
        satellite: sat.satelliteId,
        ...result.data,
      },
    });
  } catch (err) { next(err); }
};

/** POST /api/ml/collision — run ML conjunction analysis on all active satellites */
const runCollisionAnalysis = async (req, res, next) => {
  try {
    const { uncertaintyM = 300, steps = 2160 } = req.body;

    // Load all active satellites from DB
    const satellites = await Satellite.find({ status: "Active" }).lean();
    if (satellites.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Need at least 2 active satellites"
      });
    }

    const mlObjects = satellites.map(mlService.satelliteToMLInput);
    const result    = await mlService.analyseCollisions(mlObjects, steps, uncertaintyM);

    if (!result) {
      return res.status(503).json({
        success: false,
        message: "ML service unavailable",
      });
    }

    const report = result.data;

    // ── Auto-raise alerts for High/Critical conjunctions ──
    const newAlerts = [];
    for (const c of (report.conjunctions || [])) {
      if (c.risk_level === "HIGH" || c.risk_level === "CRITICAL") {
        const alert = await Alert.create({
          alertId:  `ML-${uuidv4().slice(0,8).toUpperCase()}`,
          title:    `ML Collision Prediction: ${c.risk_level}`,
          message:  `${c.object_a} ↔ ${c.object_b} | Miss: ${c.miss_distance_km} km | TCA: ${c.tca_minutes} min`,
          severity: c.risk_level === "CRITICAL" ? "Critical" : "High",
          category: "Collision",
          collision: {
            etaSeconds:  Math.round(c.tca_minutes * 60),
            probability: c.collision_probability_pct,
            distanceKm:  c.miss_distance_km,
          },
        }).catch(() => null);
        if (alert) newAlerts.push(alert);
      }
    }

    logger.info(`ML collision analysis: ${report.conjunctions?.length || 0} conjunctions, ${newAlerts.length} alerts raised`);

    res.json({
      success: true,
      data: {
        ...report,
        alerts_raised: newAlerts.length,
      },
    });
  } catch (err) { next(err); }
};

module.exports = { getMLHealth, predictTrajectory, runCollisionAnalysis };