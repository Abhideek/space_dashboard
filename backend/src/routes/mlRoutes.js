/**
 * backend/src/routes/mlRoutes.js
 */
const router = require("express").Router();
const ctrl   = require("../controllers/mlController");

// GET  /api/ml/health       — check Python ML service is running
// POST /api/ml/trajectory   — predict trajectory for a satellite
// POST /api/ml/collision    — run full conjunction analysis

router.get("/health",       ctrl.getMLHealth);
router.post("/trajectory",  ctrl.predictTrajectory);
router.post("/collision",   ctrl.runCollisionAnalysis);

module.exports = router;