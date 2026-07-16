/**
 * src/services/collisionService.js
 * Collision prediction engine.
 *
 * For a production system this would integrate a proper
 * SGP4/SDP4 propagator or call a service like LeoLabs.
 * Here we use a simplified geometric approach suitable
 * for demonstration and integration testing.
 */

const Satellite = require("../models/Satellite");
const Debris    = require("../models/Debris");
const Alert     = require("../models/Alert");
const logger    = require("../utils/logger");
const { v4: uuidv4 } = require("uuid");

/** Haversine distance between two lat/lng points (km) */
const haversineKm = (lat1, lon1, lat2, lon2) => {
  const R    = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/**
 * 3-D distance between two objects (accounts for altitude difference).
 */
const distance3dKm = (p1, p2) => {
  const surfaceKm = haversineKm(p1.latitude, p1.longitude, p2.latitude, p2.longitude);
  const altDiff   = Math.abs((p1.altitude || 0) - (p2.altitude || 0));
  return Math.sqrt(surfaceKm ** 2 + altDiff ** 2);
};

/**
 * Compute a probability score (0–100) from 3-D distance.
 * Simple inverse-distance model; replace with SGP4 for production.
 */
const distanceToProbability = (distKm) => {
  if (distKm <= 0)   return 100;
  if (distKm >= 100) return 0;
  // Exponential decay: prob = 100 * e^(-distKm / 15)
  return Math.round(100 * Math.exp(-distKm / 15));
};

/**
 * Run the full conjunction analysis across all active satellites and debris.
 * Returns an array of conjunction records sorted by probability (desc).
 */
const runConjunctionAnalysis = async () => {
  const [satellites, debrisObjects] = await Promise.all([
    Satellite.find({ status: "Active" }).lean(),
    Debris.find({}).lean(),
  ]);

  const conjunctions = [];

  for (const sat of satellites) {
    for (const deb of debrisObjects) {
      const distKm      = distance3dKm(sat.position, deb.position);
      const probability = distanceToProbability(distKm);

      // Only report conjunctions within 100 km
      if (distKm < 100) {
        // Rough TCA estimate: time for objects to close at relative velocity
        const relVelocity  = Math.abs(sat.orbit.velocity - deb.velocity.speed) || 0.5;
        const etaSeconds   = Math.round((distKm / relVelocity) * 3.6); // approx

        conjunctions.push({
          satellite:    { id: sat.satelliteId, name: sat.name, _id: sat._id },
          debris:       { id: deb.debrisId,    origin: deb.origin, _id: deb._id },
          distanceKm:   Math.round(distKm * 100) / 100,
          probability,
          etaSeconds,
          severity:     probability >= 10 ? "High" : probability >= 2 ? "Medium" : "Low",
          computedAt:   new Date(),
        });
      }
    }
  }

  // Sort by probability descending
  conjunctions.sort((a, b) => b.probability - a.probability);

  logger.info(`Conjunction analysis complete: ${conjunctions.length} conjunctions found`);
  return conjunctions;
};

/**
 * Run analysis and automatically raise Alert documents for
 * any new High/Medium conjunctions not already alerted.
 * Returns the list of newly created alerts.
 */
const raiseConjunctionAlerts = async () => {
  const conjunctions = await runConjunctionAnalysis();
  const highRisk     = conjunctions.filter((c) => c.severity !== "Low");
  const newAlerts    = [];

  for (const c of highRisk) {
    // Avoid duplicate alerts for the same pair in the last hour
    const oneHourAgo    = new Date(Date.now() - 60 * 60 * 1000);
    const alreadyRaised = await Alert.findOne({
      "satellite": c.satellite._id,
      "debris":    c.debris._id,
      "category":  "Collision",
      "createdAt": { $gte: oneHourAgo },
    });

    if (alreadyRaised) continue;

    const alert = await Alert.create({
      alertId:  `ALERT-${uuidv4().slice(0, 8).toUpperCase()}`,
      title:    `Potential Collision Detected`,
      message:  `${c.satellite.id} may collide with ${c.debris.id}. Distance: ${c.distanceKm} km. Probability: ${c.probability}%.`,
      severity: c.severity,
      category: "Collision",
      satellite: c.satellite._id,
      debris:    c.debris._id,
      collision: {
        etaSeconds:  c.etaSeconds,
        probability: c.probability,
        distanceKm:  c.distanceKm,
      },
    });

    newAlerts.push(alert);
    logger.warn(`Alert raised: ${alert.alertId} — ${alert.message}`);
  }

  return newAlerts;
};

/**
 * Return the latest conjunction analysis (no DB writes).
 * Used by the GET /api/collisions route.
 */
const getCollisionPredictions = async () => {
  return runConjunctionAnalysis();
};

module.exports = {
  getCollisionPredictions,
  runConjunctionAnalysis,
  raiseConjunctionAlerts,
};