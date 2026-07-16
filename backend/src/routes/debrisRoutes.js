/**
 * src/routes/debrisRoutes.js
 */
const router = require("express").Router();
const ctrl   = require("../controllers/debrisController");

// GET    /api/debris              — list all debris (?riskLevel=High)
// GET    /api/debris/stats        — risk-level breakdown
// GET    /api/debris/:id          — get one
// POST   /api/debris              — add single debris object
// POST   /api/debris/bulk         — bulk upsert array
// DELETE /api/debris/:id          — remove (re-entry / de-catalogued)

router.get("/",        ctrl.getDebris);
router.get("/stats",   ctrl.getStats);
router.get("/:id",     ctrl.getDebrisById);
router.post("/",       ctrl.createDebris);
router.post("/bulk",   ctrl.bulkUpsert);
router.delete("/:id",  ctrl.deleteDebris);

module.exports = router;