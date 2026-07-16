/**
 * src/routes/satelliteRoutes.js
 */
const router = require("express").Router();
const ctrl   = require("../controllers/satelliteController");

// GET    /api/satellites              — list all (filterable by ?status=Active)
// POST   /api/satellites              — register new satellite
// GET    /api/satellites/stats        — fleet statistics
// GET    /api/satellites/:id          — get one by satelliteId
// PATCH  /api/satellites/:id/position — update live position
// PATCH  /api/satellites/:id/decommission

router.get("/",              ctrl.getSatellites);
router.get("/stats",         ctrl.getStats);
router.get("/:id",           ctrl.getSatelliteById);
router.post("/",             ctrl.createSatellite);
router.patch("/:id/position",      ctrl.updatePosition);
router.patch("/:id/decommission",  ctrl.decommission);

module.exports = router;