/**
 * src/services/debrisService.js
 * Business logic for space debris ingestion, retrieval, and risk scoring.
 */

const Debris    = require("../models/Debris");
const Satellite = require("../models/Satellite");
const logger    = require("../utils/logger");

/**
 * Retrieve all debris objects with optional filters.
 */
const getAllDebris = async (filters = {}) => {
  const query = {};
  if (filters.riskLevel) query.riskLevel = filters.riskLevel;
  if (filters.size)      query.size      = filters.size;
  if (filters.maxDist)   query.closestApproachKm = { $lte: Number(filters.maxDist) };

  return Debris.find(query)
    .populate("threatenedSatellites", "satelliteId name status")
    .sort({ riskLevel: -1, closestApproachKm: 1 })
    .lean();
};

/**
 * Retrieve a single debris object.
 */
const getDebrisById = async (debrisId) => {
  const debris = await Debris.findOne({ debrisId: debrisId.toUpperCase() })
    .populate("threatenedSatellites", "satelliteId name")
    .lean();
  if (!debris) throw Object.assign(new Error(`Debris ${debrisId} not found`), { status: 404 });
  return debris;
};

/**
 * Ingest a new debris object (e.g. from an external radar feed).
 * Automatically computes risk level based on altitude proximity to satellites.
 */
const createDebris = async (data) => {
  // Auto-compute risk level if not supplied
  if (!data.riskLevel) {
    data.riskLevel = computeRiskLevel(data.closestApproachKm);
  }

  // Check for duplicate debrisId
  const existing = await Debris.findOne({ debrisId: data.debrisId?.toUpperCase() });
  if (existing) throw Object.assign(new Error(`Debris ${data.debrisId} already exists`), { status: 409 });

  const debris = await Debris.create(data);
  logger.info(`Debris ingested: ${debris.debrisId} [${debris.riskLevel}]`);
  return debris;
};

/**
 * Bulk upsert — used by the real-time tracking feed to update many objects at once.
 * @param {Array} debrisArray - array of debris data objects
 */
const bulkUpsertDebris = async (debrisArray) => {
  const ops = debrisArray.map((d) => ({
    updateOne: {
      filter: { debrisId: d.debrisId.toUpperCase() },
      update: {
        $set: {
          ...d,
          riskLevel:   computeRiskLevel(d.closestApproachKm),
          lastUpdated: new Date(),
        },
      },
      upsert: true,
    },
  }));

  const result = await Debris.bulkWrite(ops);
  logger.info(`Debris bulk upsert: ${result.upsertedCount} inserted, ${result.modifiedCount} updated`);
  return result;
};

/**
 * Delete a debris record when it re-enters atmosphere or is no longer tracked.
 */
const deleteDebris = async (debrisId) => {
  const result = await Debris.findOneAndDelete({ debrisId: debrisId.toUpperCase() });
  if (!result) throw Object.assign(new Error(`Debris ${debrisId} not found`), { status: 404 });
  logger.info(`Debris removed: ${debrisId}`);
  return result;
};

/**
 * Return a count summary grouped by risk level.
 */
const getDebrisStats = async () => {
  return Debris.aggregate([
    {
      $group: {
        _id:   "$riskLevel",
        count: { $sum: 1 },
        avgAltitude: { $avg: "$position.altitude" },
        avgDistance: { $avg: "$closestApproachKm" },
      },
    },
    { $sort: { _id: 1 } },
  ]);
};

// ── Helpers ───────────────────────────────────────────

/**
 * Map closest-approach distance to a risk level.
 * Rules (adjustable):
 *   < 5 km  → High
 *   < 25 km → Medium
 *   else    → Low
 */
const computeRiskLevel = (closestApproachKm) => {
  if (closestApproachKm == null) return "Low";
  if (closestApproachKm < 5)    return "High";
  if (closestApproachKm < 25)   return "Medium";
  return "Low";
};

module.exports = {
  getAllDebris,
  getDebrisById,
  createDebris,
  bulkUpsertDebris,
  deleteDebris,
  getDebrisStats,
};