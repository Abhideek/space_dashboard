/**
 * frontend/src/hooks/useMLData.js
 *
 * React hook that:
 *  1. Polls the ML collision endpoint every 2 minutes
 *  2. Listens to Socket.io for real-time ML updates
 *  3. Exposes trajectory predictions on demand
 *
 * Usage in any component:
 *   const { mlCollisions, mlTrajectory, mlStatus, runMLAnalysis } = useMLData();
 */

import { useState, useEffect, useCallback, useRef } from "react";
import socket from "../services/socket";
import {
  fetchMLHealth,
  fetchMLCollisions,
  fetchTrajectoryPrediction,
} from "../services/mlApi";

export default function useMLData(primarySatelliteId = "SAT-ALPHA-7") {
  const [mlStatus,     setMLStatus]     = useState("unknown"); // ok | unavailable | unknown
  const [mlCollisions, setMLCollisions] = useState(null);
  const [mlTrajectory, setMLTrajectory] = useState(null);
  const [mlLoading,    setMLLoading]    = useState(false);
  const [mlError,      setMLError]      = useState(null);

  const pollRef = useRef(null);

  // ── Check ML service health ───────────────────────
  useEffect(() => {
    fetchMLHealth()
      .then(() => setMLStatus("ok"))
      .catch(() => setMLStatus("unavailable"));
  }, []);

  // ── Socket.io: listen for ML broadcasts ───────────
  useEffect(() => {
    const onCollision = (data) => {
      setMLCollisions(data);
    };
    const onTrajectory = (data) => {
      if (data.satellite === primarySatelliteId) {
        setMLTrajectory(data);
      }
    };

    socket.on("ml:collision_update",  onCollision);
    socket.on("ml:trajectory_update", onTrajectory);

    return () => {
      socket.off("ml:collision_update",  onCollision);
      socket.off("ml:trajectory_update", onTrajectory);
    };
  }, [primarySatelliteId]);

  // ── Poll ML collision analysis every 2 minutes ────
  useEffect(() => {
    if (mlStatus !== "ok") return;

    const poll = async () => {
      try {
        const result = await fetchMLCollisions(2160, 300);
        setMLCollisions(result);
      } catch (err) {
        console.warn("ML collision poll failed:", err.message);
      }
    };

    poll();   // Run immediately on mount
    pollRef.current = setInterval(poll, 2 * 60 * 1000);

    return () => clearInterval(pollRef.current);
  }, [mlStatus]);

  // ── Manual trigger: run analysis now ─────────────
  const runMLAnalysis = useCallback(async () => {
    setMLLoading(true);
    setMLError(null);
    try {
      const result = await fetchMLCollisions(2160, 300);
      setMLCollisions(result);
    } catch (err) {
      setMLError(err.message);
    } finally {
      setMLLoading(false);
    }
  }, []);

  // ── Fetch trajectory for a specific satellite ─────
  const fetchTrajectory = useCallback(async (satId = primarySatelliteId, steps = 540) => {
    setMLLoading(true);
    try {
      const result = await fetchTrajectoryPrediction(satId, steps);
      setMLTrajectory(result);
      return result;
    } catch (err) {
      setMLError(err.message);
      return null;
    } finally {
      setMLLoading(false);
    }
  }, [primarySatelliteId]);

  return {
    mlStatus,
    mlCollisions,
    mlTrajectory,
    mlLoading,
    mlError,
    runMLAnalysis,
    fetchTrajectory,
  };
}