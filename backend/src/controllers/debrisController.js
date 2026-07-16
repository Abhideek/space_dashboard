/**
 * src/controllers/debrisController.js
 */
const debrisService = require("../services/debrisService");

const getDebris = async (req, res, next) => {
  try {
    const data = await debrisService.getAllDebris(req.query);
    res.json({ success: true, count: data.length, data });
  } catch (err) { next(err); }
};

const getDebrisById = async (req, res, next) => {
  try {
    res.json({ success: true, data: await debrisService.getDebrisById(req.params.id) });
  } catch (err) { next(err); }
};

const createDebris = async (req, res, next) => {
  try {
    const debris = await debrisService.createDebris(req.body);
    res.status(201).json({ success: true, data: debris });
  } catch (err) { next(err); }
};

const bulkUpsert = async (req, res, next) => {
  try {
    if (!Array.isArray(req.body)) return res.status(400).json({ success: false, message: "Body must be an array" });
    const result = await debrisService.bulkUpsertDebris(req.body);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
};

const deleteDebris = async (req, res, next) => {
  try {
    await debrisService.deleteDebris(req.params.id);
    res.json({ success: true, message: `Debris ${req.params.id} removed` });
  } catch (err) { next(err); }
};

const getStats = async (req, res, next) => {
  try {
    res.json({ success: true, data: await debrisService.getDebrisStats() });
  } catch (err) { next(err); }
};

module.exports = { getDebris, getDebrisById, createDebris, bulkUpsert, deleteDebris, getStats };