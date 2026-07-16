/**
 * src/services/api.js
 * All REST API calls to the backend.
 * Uses the Vite proxy so we never hardcode ports.
 */

const BASE = "/api";

const handleResponse = async (res) => {
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "API error");
  return json.data;
};

// ── Satellites ─────────────────────────────────────────
export const fetchSatellites = (params = "") =>
  fetch(`${BASE}/satellites${params}`).then(handleResponse);

export const fetchSatelliteById = (id) =>
  fetch(`${BASE}/satellites/${id}`).then(handleResponse);

export const fetchFleetStats = () =>
  fetch(`${BASE}/satellites/stats`).then(handleResponse);

// ── Debris ─────────────────────────────────────────────
export const fetchDebris = (params = "") =>
  fetch(`${BASE}/debris${params}`).then(handleResponse);

export const postDebris = (body) =>
  fetch(`${BASE}/debris`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then(handleResponse);

// ── Alerts ─────────────────────────────────────────────
export const fetchAlerts = (params = "") =>
  fetch(`${BASE}/alerts${params}`).then(handleResponse);

export const acknowledgeAlert = (alertId, username = "operator") =>
  fetch(`${BASE}/alerts/${alertId}/acknowledge`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username }),
  }).then(handleResponse);

export const resolveAlert = (alertId) =>
  fetch(`${BASE}/alerts/${alertId}/resolve`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
  }).then(handleResponse);

// ── Telemetry ──────────────────────────────────────────
export const fetchTelemetry = (satelliteId, limit = 20) =>
  fetch(`${BASE}/telemetry/${satelliteId}?limit=${limit}`).then(handleResponse);

export const fetchLatestTelemetry = (satelliteId) =>
  fetch(`${BASE}/telemetry/${satelliteId}/latest`).then(handleResponse);

// ── Collisions ─────────────────────────────────────────
export const fetchCollisions = () =>
  fetch(`${BASE}/collisions`).then(handleResponse);

export const runCollisionAnalysis = () =>
  fetch(`${BASE}/collisions/analyze`, { method: "POST" }).then(handleResponse);