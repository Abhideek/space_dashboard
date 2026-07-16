/**
 * src/services/alertService.js
 * Business logic for creating, retrieving, and managing mission alerts.
 */

const Alert  = require("../models/Alert");
const logger = require("../utils/logger");
const { v4: uuidv4 } = require("uuid");

const getAlerts = async (filters = {}) => {
  const query = { resolved: false };
  if (filters.severity)     query.severity     = filters.severity;
  if (filters.category)     query.category     = filters.category;
  if (filters.acknowledged !== undefined) query.acknowledged = filters.acknowledged === "true";

  return Alert.find(query)
    .populate("satellite", "satelliteId name")
    .populate("debris",    "debrisId origin")
    .sort({ severity: -1, createdAt: -1 })
    .limit(Number(filters.limit) || 50)
    .lean();
};

const getAlertById = async (alertId) => {
  const alert = await Alert.findOne({ alertId })
    .populate("satellite", "satelliteId name status")
    .populate("debris",    "debrisId riskLevel origin");
  if (!alert) throw Object.assign(new Error(`Alert ${alertId} not found`), { status: 404 });
  return alert;
};

const createAlert = async (data) => {
  const alert = await Alert.create({
    alertId: data.alertId || `ALERT-${uuidv4().slice(0, 8).toUpperCase()}`,
    ...data,
  });
  logger.info(`Alert created: ${alert.alertId} [${alert.severity}]`);
  return alert;
};

const acknowledgeAlert = async (alertId, username = "system") => {
  const alert = await Alert.findOneAndUpdate(
    { alertId },
    { acknowledged: true, acknowledgedBy: username, acknowledgedAt: new Date() },
    { new: true }
  );
  if (!alert) throw Object.assign(new Error(`Alert ${alertId} not found`), { status: 404 });
  logger.info(`Alert acknowledged: ${alertId} by ${username}`);
  return alert;
};

const resolveAlert = async (alertId) => {
  const alert = await Alert.findOneAndUpdate(
    { alertId },
    { resolved: true, resolvedAt: new Date() },
    { new: true }
  );
  if (!alert) throw Object.assign(new Error(`Alert ${alertId} not found`), { status: 404 });
  return alert;
};

const getAlertStats = async () => {
  return Alert.aggregate([
    { $match: { resolved: false } },
    { $group: { _id: "$severity", count: { $sum: 1 }, unacked: { $sum: { $cond: ["$acknowledged", 0, 1] } } } },
    { $sort: { _id: 1 } },
  ]);
};

module.exports = { getAlerts, getAlertById, createAlert, acknowledgeAlert, resolveAlert, getAlertStats };