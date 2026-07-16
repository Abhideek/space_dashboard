/**
 * src/controllers/collisionController.js
 */
const collisionService = require("../services/collisionService");

/** GET /api/collisions — run live conjunction analysis */
const getPredictions = async (req, res, next) => {
  try {
    const predictions = await collisionService.getCollisionPredictions();
    res.json({
      success:   true,
      count:     predictions.length,
      computedAt: new Date(),
      data:      predictions,
    });
  } catch (err) { next(err); }
};

/** POST /api/collisions/analyze — run analysis and raise alerts */
const runAndAlert = async (req, res, next) => {
  try {
    const newAlerts = await collisionService.raiseConjunctionAlerts();
    res.json({
      success:      true,
      alertsRaised: newAlerts.length,
      data:         newAlerts,
    });
  } catch (err) { next(err); }
};

module.exports = { getPredictions, runAndAlert };