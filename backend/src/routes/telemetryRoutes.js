/**
 * src/routes/telemetryRoutes.js
 */
const router = require("express").Router();
const ctrl   = require("../controllers/telemetryController");

// GET /api/telemetry/:satelliteId          — history (last N readings)
// GET /api/telemetry/:satelliteId/latest   — most recent snapshot

router.get("/:satelliteId",         ctrl.getTelemetry);
router.get("/:satelliteId/latest",  ctrl.getLatest);

module.exports = router;