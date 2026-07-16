/**
 * backend/src/services/mlService.js
 *
 * HTTP client that calls the Python ML microservice (port 5002).
 *
 * All methods return plain JS objects — controllers/socket
 * handlers use these results without knowing about the Python layer.
 *
 * Includes:
 *  - Retry logic (up to 3 attempts)
 *  - Timeout (10s default)
 *  - Graceful degradation (returns null if ML service is down)
 */

const logger = require("../utils/logger");

const ML_BASE    = process.env.ML_SERVICE_URL || "http://localhost:5002";
const TIMEOUT_MS = Number(process.env.ML_TIMEOUT_MS) || 10_000;
const MAX_RETRY  = 2;

// ── Simple fetch wrapper with timeout ─────────────────
const fetchWithTimeout = async (url, options = {}, timeoutMs = TIMEOUT_MS) => {
  const controller = new AbortController();
  const timer      = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw Object.assign(
        new Error(body.error || `ML service error ${res.status}`),
        { status: res.status }
      );
    }
    return res.json();
  } finally {
    clearTimeout(timer);
  }
};

// ── Retry wrapper ─────────────────────────────────────
const withRetry = async (fn, label, retries = MAX_RETRY) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt === retries || err.name === "AbortError") {
        logger.warn(`ML ${label} failed after ${attempt} attempt(s): ${err.message}`);
        return null;   // Graceful degradation — don't crash the backend
      }
      logger.warn(`ML ${label} attempt ${attempt} failed, retrying...`);
      await new Promise(r => setTimeout(r, 500 * attempt));
    }
  }
};

// ══════════════════════════════════════════════════════
// EXPORTED FUNCTIONS
// ══════════════════════════════════════════════════════

/**
 * Check if the ML service is reachable.
 * @returns {object|null}
 */
const checkHealth = () =>
  withRetry(
    () => fetchWithTimeout(`${ML_BASE}/health`, {}, 3000),
    "health"
  );

/**
 * Predict orbital trajectory for a single space object.
 *
 * @param {object} params
 * @param {string} params.name         - Object identifier
 * @param {object} params.position     - { x, y, z }  metres
 * @param {object} params.velocity     - { vx, vy, vz }  m/s
 * @param {number} [params.steps=540]  - Integration steps
 * @param {number} [params.dt=10]      - Time step (seconds)
 *
 * @returns {object|null}  Trajectory data or null on failure
 */
const predictTrajectory = (params) =>
  withRetry(
    () => fetchWithTimeout(
      `${ML_BASE}/trajectory/predict`,
      {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(params),
      },
      15_000   // Longer timeout for trajectory computation
    ),
    "trajectory/predict"
  );

/**
 * Run conjunction (collision) analysis for multiple objects.
 *
 * @param {object[]} objects        - Array of { name, position, velocity }
 * @param {number}   steps          - Simulation steps
 * @param {number}   uncertaintyM   - Position uncertainty in metres
 *
 * @returns {object|null}  Conjunction report or null on failure
 */
const analyseCollisions = (objects, steps = 2160, uncertaintyM = 300) =>
  withRetry(
    () => fetchWithTimeout(
      `${ML_BASE}/collision/analyse`,
      {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ objects, steps, uncertainty_m: uncertaintyM }),
      },
      30_000   // Collision analysis can take longer
    ),
    "collision/analyse"
  );

/**
 * Convert a Mongoose Satellite document → ML service format.
 * Keeps the mapping in one place so it's easy to update.
 *
 * @param {object} sat  - Satellite document from MongoDB
 * @returns {object}    - { name, position, velocity }
 */
const satelliteToMLInput = (sat) => ({
  name: sat.satelliteId,
  position: {
    x: sat.position.latitude  * 111_319,    // rough lat→metres (demo)
    y: sat.position.longitude * 111_319,
    z: (sat.position.altitude + 6371) * 1000,  // alt km → metres from centre
  },
  velocity: {
    vx: sat.orbit?.velocity ? sat.orbit.velocity * 1000 * 0.1 : 0,
    vy: sat.orbit?.velocity ? sat.orbit.velocity * 1000 * 0.9 : 7500,
    vz: sat.orbit?.velocity ? sat.orbit.velocity * 1000 * 0.05 : 0,
  },
});

module.exports = {
  checkHealth,
  predictTrajectory,
  analyseCollisions,
  satelliteToMLInput,
};