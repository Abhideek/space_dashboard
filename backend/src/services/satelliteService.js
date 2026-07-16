/**
 * src/services/satelliteService.js
 * Business logic for satellite CRUD and position updates.
 * Controllers call these functions — never hit the DB directly in routes.
 */

const Satellite = require("../models/Satellite");
const Telemetry = require("../models/Telemetry");
const logger    = require("../utils/logger");

/**
 * Return all satellites, optionally filtered by status.
 * @param {object} filters - e.g. { status: "Active" }
 */
const getAllSatellites = async (filters = {}) => {
  const query = {};
  if (filters.status) query.status = filters.status;
  if (filters.minAlt) query["position.altitude"] = { $gte: Number(filters.minAlt) };
  if (filters.maxAlt) query["position.altitude"] = { ...query["position.altitude"], $lte: Number(filters.maxAlt) };

  return Satellite.find(query).sort({ satelliteId: 1 }).lean();
};

/**
 * Return a single satellite by its string ID (e.g. "SAT-ALPHA-7").
 */
const getSatelliteById = async (satelliteId) => {
  const sat = await Satellite.findOne({ satelliteId: satelliteId.toUpperCase() }).lean();
  if (!sat) throw Object.assign(new Error(`Satellite ${satelliteId} not found`), { status: 404 });
  return sat;
};

/**
 * Create a new satellite record.
 * @param {object} data - Satellite fields from request body
 */
const createSatellite = async (data) => {
  // Check for duplicate ID
  const existing = await Satellite.findOne({ satelliteId: data.satelliteId?.toUpperCase() });
  if (existing) throw Object.assign(new Error(`Satellite ${data.satelliteId} already exists`), { status: 409 });

  const satellite = await Satellite.create(data);
  logger.info(`Satellite created: ${satellite.satelliteId}`);
  return satellite;
};

/**
 * Update a satellite's position and orbital data (called by live tracker).
 * Also persists a Telemetry snapshot for historical records.
 */
const updateSatellitePosition = async (satelliteId, positionData) => {
  const sat = await Satellite.findOneAndUpdate(
    { satelliteId: satelliteId.toUpperCase() },
    {
      "position.latitude":  positionData.latitude,
      "position.longitude": positionData.longitude,
      "position.altitude":  positionData.altitude,
      "orbit.velocity":     positionData.velocity,
    },
    { new: true, runValidators: true }
  );

  if (!sat) throw Object.assign(new Error(`Satellite ${satelliteId} not found`), { status: 404 });

  // Persist telemetry snapshot asynchronously (fire-and-forget)
  Telemetry.create({
    satellite:   sat._id,
    satelliteId: sat.satelliteId,
    position:    sat.position,
    velocity:    sat.orbit.velocity,
    health:      sat.health,
    signal:      sat.signal,
    fuelLevel:   sat.fuelLevel,
    recordedAt:  new Date(),
  }).catch((err) => logger.error(`Telemetry save failed: ${err.message}`));

  return sat;
};

/**
 * Soft-delete by setting status to "Decommissioned".
 */
const decommissionSatellite = async (satelliteId) => {
  const sat = await Satellite.findOneAndUpdate(
    { satelliteId: satelliteId.toUpperCase() },
    { status: "Decommissioned" },
    { new: true }
  );
  if (!sat) throw Object.assign(new Error(`Satellite ${satelliteId} not found`), { status: 404 });
  logger.info(`Satellite decommissioned: ${satelliteId}`);
  return sat;
};

/**
 * Return fleet-wide statistics summary.
 */
const getFleetStats = async () => {
  const stats = await Satellite.aggregate([
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        avgHealth:   { $avg: "$health.overall" },
        avgAltitude: { $avg: "$position.altitude" },
        avgVelocity: { $avg: "$orbit.velocity" },
      },
    },
  ]);

  const total = await Satellite.countDocuments();

  return {
    total,
    byStatus: stats,
    averages: stats.reduce(
      (acc, s) => {
        acc.health   += s.avgHealth   * s.count;
        acc.altitude += s.avgAltitude * s.count;
        acc.velocity += s.avgVelocity * s.count;
        return acc;
      },
      { health: 0, altitude: 0, velocity: 0 }
    ),
  };
};

module.exports = {
  getAllSatellites,
  getSatelliteById,
  createSatellite,
  updateSatellitePosition,
  decommissionSatellite,
  getFleetStats,
};