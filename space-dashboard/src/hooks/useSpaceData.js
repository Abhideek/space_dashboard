/**
 * src/hooks/useSpaceData.js
 *
 * Central data hook — fetches satellites, debris, alerts and
 * collisions from the REST API, then keeps them live via Socket.io.
 *
 * Returns everything the dashboard needs in one object.
 */

import { useState, useEffect, useCallback, useRef } from "react";
import socket from "../services/socket";
import {
  fetchSatellites,
  fetchDebris,
  fetchAlerts,
  fetchCollisions,
  acknowledgeAlert as apiAckAlert,
} from "../services/api";

const genTime = () =>
  new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" });

export default function useSpaceData() {
  // ── REST state ───────────────────────────────────────
  const [satellites,  setSatellites]  = useState([]);
  const [debris,      setDebris]      = useState([]);
  const [alerts,      setAlerts]      = useState([]);
  const [collisions,  setCollisions]  = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState(null);

  // ── Live telemetry state ─────────────────────────────
  const [currentVel, setCurrentVel] = useState(7.66);
  const [velData,    setVelData]    = useState(() =>
    Array.from({ length: 10 }, (_, i) => ({
      time:     `${10 + i}:00`,
      velocity: +(6.5 + Math.random() * 2.5).toFixed(2),
      altitude: +(490 + Math.random() * 80).toFixed(0),
    }))
  );

  // ── Socket status ────────────────────────────────────
  const [isConnected, setIsConnected] = useState(false);
  const [systemStats, setSystemStats] = useState({});

  // Keep alerts ref fresh for socket callbacks
  const alertsRef = useRef(alerts);
  useEffect(() => { alertsRef.current = alerts; }, [alerts]);

  // ── Initial data fetch ───────────────────────────────
  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [sats, deb, alts, cols] = await Promise.allSettled([
        fetchSatellites(),
        fetchDebris(),
        fetchAlerts(),
        fetchCollisions(),
      ]);

      if (sats.status  === "fulfilled") setSatellites(sats.value);
      if (deb.status   === "fulfilled") setDebris(deb.value);
      if (alts.status  === "fulfilled") setAlerts(normaliseAlerts(alts.value));
      if (cols.status  === "fulfilled") setCollisions(cols.value);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  // ── Socket.io event listeners ────────────────────────
  useEffect(() => {
    // Connection state
    const onConnect    = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    // Live telemetry tick — update velocity chart
    const onTelemetryTick = ({ satellites: ticks }) => {
      if (!ticks || ticks.length === 0) return;
      const primary = ticks[0]; // SAT-ALPHA-7 equivalent
      const vel = +(primary.velocity || 7.66).toFixed(2);

      setCurrentVel(vel);
      setVelData((prev) => [
        ...prev.slice(1),
        { time: genTime(), velocity: vel, altitude: primary.position?.altitude || 550 },
      ]);

      // Also update satellite positions in state
      setSatellites((prev) =>
        prev.map((sat) => {
          const tick = ticks.find((t) => t.satelliteId === sat.satelliteId);
          if (!tick) return sat;
          return {
            ...sat,
            position: tick.position || sat.position,
            orbit: { ...sat.orbit, velocity: tick.velocity || sat.orbit?.velocity },
            health: { ...sat.health, ...tick.health },
            signal:    tick.signal    ?? sat.signal,
            fuelLevel: tick.fuelLevel ?? sat.fuelLevel,
          };
        })
      );
    };

    // New alert from server
    const onAlertNew = (alert) => {
      setAlerts((prev) => {
        const exists = prev.find((a) => a.alertId === alert.alertId);
        if (exists) return prev;
        return [normaliseAlert(alert), ...prev];
      });
    };

    // Alert acknowledged by someone else
    const onAlertAck = ({ alertId }) => {
      setAlerts((prev) =>
        prev.map((a) => (a.alertId === alertId ? { ...a, acknowledged: true, ack: true } : a))
      );
    };

    // Collision update
    const onCollisionUpdate = ({ predictions }) => {
      if (predictions) setCollisions(predictions);
    };

    // System-wide stats
    const onSystemStats = (stats) => setSystemStats(stats);

    socket.on("connect",          onConnect);
    socket.on("disconnect",       onDisconnect);
    socket.on("telemetry:tick",   onTelemetryTick);
    socket.on("alert:new",        onAlertNew);
    socket.on("alert:acknowledged", onAlertAck);
    socket.on("collision:update", onCollisionUpdate);
    socket.on("system:stats",     onSystemStats);

    // Subscribe to primary satellite room for targeted updates
    if (socket.connected) {
      socket.emit("subscribe:satellite", { satelliteId: "SAT-ALPHA-7" });
    }
    socket.on("connect", () => {
      socket.emit("subscribe:satellite", { satelliteId: "SAT-ALPHA-7" });
    });

    return () => {
      socket.off("connect",           onConnect);
      socket.off("disconnect",        onDisconnect);
      socket.off("telemetry:tick",    onTelemetryTick);
      socket.off("alert:new",         onAlertNew);
      socket.off("alert:acknowledged",onAlertAck);
      socket.off("collision:update",  onCollisionUpdate);
      socket.off("system:stats",      onSystemStats);
    };
  }, []);

  // ── Alert actions ────────────────────────────────────
  const ackAlert = useCallback(async (alertId) => {
    // Optimistic UI update
    setAlerts((prev) =>
      prev.map((a) => (a.alertId === alertId || a.id === alertId ? { ...a, ack: true, acknowledged: true } : a))
    );
    try {
      await apiAckAlert(alertId, "operator");
      // Also emit via socket so other clients see it
      socket.emit("acknowledge:alert", { alertId, username: "operator" });
    } catch (err) {
      console.error("Ack failed:", err.message);
    }
  }, []);

  const ackAll = useCallback(async () => {
    const unacked = alerts.filter((a) => !a.ack && !a.acknowledged);
    setAlerts((prev) => prev.map((a) => ({ ...a, ack: true, acknowledged: true })));
    await Promise.allSettled(unacked.map((a) => apiAckAlert(a.alertId || a.id)));
  }, [alerts]);

  return {
    // Data
    satellites,
    debris,
    alerts,
    collisions,
    // Live telemetry
    currentVel,
    velData,
    // Status
    loading,
    error,
    isConnected,
    systemStats,
    // Actions
    ackAlert,
    ackAll,
    refresh: loadAll,
  };
}

// ── Normalisers — map DB shape → UI shape ────────────────
const normaliseAlert = (a) => ({
  ...a,
  id:     a._id     || a.id,
  alertId: a.alertId || a._id,
  level:  a.severity || a.level || "Low",
  color:  severityColor(a.severity || a.level),
  title:  a.title,
  sub:    a.message || a.sub || "",
  detail: a.collision
    ? `ETA: ${formatEta(a.collision.etaSeconds)}  ·  ${a.collision.probability?.toFixed(1)}% prob`
    : a.detail || "",
  time:   timeAgo(a.createdAt || new Date()),
  eta:    a.collision ? formatEta(a.collision.etaSeconds) : "—",
  ack:    a.acknowledged || false,
});

const normaliseAlerts = (arr) => (arr || []).map(normaliseAlert);

const severityColor = (s) =>
  s === "High" || s === "Critical" ? "#ff1744"
  : s === "Medium"                 ? "#ff6d00"
  : s === "Low"                    ? "#ffd600"
  : "#00e5ff";

const formatEta = (seconds) => {
  if (!seconds) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

const timeAgo = (date) => {
  const diff = Math.floor((Date.now() - new Date(date)) / 1000);
  if (diff < 60)   return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  return `${Math.floor(diff / 3600)} hr ago`;
};