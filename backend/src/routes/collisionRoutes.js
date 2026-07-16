/**
 * src/routes/collisionRoutes.js
 */
const router = require("express").Router();
const ctrl   = require("../controllers/collisionController");

// GET  /api/collisions          — latest conjunction analysis
// POST /api/collisions/analyze  — run analysis + raise alerts

router.get("/",          ctrl.getPredictions);
router.post("/analyze",  ctrl.runAndAlert);

module.exports = router;