/**
 * src/controllers/satelliteController.js
 * Thin handler layer — validates input, calls the service,
 * and formats the HTTP response. No business logic here.
 */

const satelliteService = require("../services/satelliteService");

/** GET /api/satellites */
const getSatellites = async (req, res, next) => {
  try {
    const satellites = await satelliteService.getAllSatellites(req.query);
    res.json({
      success: true,
      count: satellites.length,
      data: satellites,
    });
  } catch (err) { next(err); }
};

/** GET /api/satellites/stats */
const getStats = async (req, res, next) => {
  try {
    const stats = await satelliteService.getFleetStats();
    res.json({ success: true, data: stats });
  } catch (err) { next(err); }
};

/** GET /api/satellites/:id */
const getSatelliteById = async (req, res, next) => {
  try {
    const satellite = await satelliteService.getSatelliteById(req.params.id);
    res.json({ success: true, data: satellite });
  } catch (err) { next(err); }
};

/** POST /api/satellites */
const createSatellite = async (req, res, next) => {
  try {
    const satellite = await satelliteService.createSatellite(req.body);
    res.status(201).json({ success: true, data: satellite });
  } catch (err) { next(err); }
};

/** PATCH /api/satellites/:id/position */
const updatePosition = async (req, res, next) => {
  try {
    const satellite = await satelliteService.updateSatellitePosition(req.params.id, req.body);
    res.json({ success: true, data: satellite });
  } catch (err) { next(err); }
};

/** PATCH /api/satellites/:id/decommission */
const decommission = async (req, res, next) => {
  try {
    const satellite = await satelliteService.decommissionSatellite(req.params.id);
    res.json({ success: true, data: satellite });
  } catch (err) { next(err); }
};

module.exports = { getSatellites, getStats, getSatelliteById, createSatellite, updatePosition, decommission };