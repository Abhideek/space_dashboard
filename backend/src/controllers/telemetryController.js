/**
 * src/controllers/telemetryController.js
 */
const Telemetry = require("../models/Telemetry");

/** GET /api/telemetry/:satelliteId?limit=50 */
const getTelemetry = async (req, res, next) => {
  try {
    const limit  = Math.min(Number(req.query.limit) || 50, 500);
    const from   = req.query.from ? new Date(req.query.from) : null;
    const query  = { satelliteId: req.params.satelliteId.toUpperCase() };
    if (from) query.recordedAt = { $gte: from };

    const data = await Telemetry.find(query)
      .sort({ recordedAt: -1 })
      .limit(limit)
      .lean();

    res.json({ success: true, count: data.length, data });
  } catch (err) { next(err); }
};

/** GET /api/telemetry/:satelliteId/latest */
const getLatest = async (req, res, next) => {
  try {
    const data = await Telemetry.findOne({ satelliteId: req.params.satelliteId.toUpperCase() })
      .sort({ recordedAt: -1 })
      .lean();
    if (!data) return res.status(404).json({ success: false, message: "No telemetry found" });
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

module.exports = { getTelemetry, getLatest };