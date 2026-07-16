/**
 * frontend/src/services/mlApi.js
 *
 * Frontend API calls for ML features.
 * All calls go through Vite proxy → Node backend → Python ML service.
 *
 * Data flow:
 *   React → /api/ml/... → Node.js → http://localhost:5002/...
 */

const BASE = "/api/ml";

const handle = async (res) => {
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "ML API error");
  return json.data;
};

/** Check if the Python ML service is reachable via the backend. */
export const fetchMLHealth = () =>
  fetch(`${BASE}/health`).then(handle);

/**
 * Predict trajectory for a satellite.
 * @param {string} satelliteId  - e.g. "SAT-ALPHA-7"
 * @param {number} steps        - integration steps (default 540 = 1.5h)
 */
export const fetchTrajectoryPrediction = (satelliteId, steps = 540) =>
  fetch(`${BASE}/trajectory`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify({ satelliteId, steps }),
  }).then(handle);

/**
 * Run ML-powered collision analysis across all active satellites.
 * @param {number} steps        - simulation steps (default 2160 = 6h)
 * @param {number} uncertaintyM - position uncertainty in metres
 */
export const fetchMLCollisions = (steps = 2160, uncertaintyM = 300) =>
  fetch(`${BASE}/collision`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify({ steps, uncertaintyM }),
  }).then(handle);