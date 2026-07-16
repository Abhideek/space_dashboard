/**
 * src/routes/alertRoutes.js
 */
const router = require("express").Router();
const ctrl   = require("../controllers/alertController");

router.get("/",              ctrl.getAlerts);
router.get("/stats",         ctrl.getStats);
router.get("/:id",           ctrl.getAlertById);
router.post("/",             ctrl.createAlert);
router.patch("/:id/acknowledge", ctrl.acknowledgeAlert);
router.patch("/:id/resolve",     ctrl.resolveAlert);

module.exports = router;