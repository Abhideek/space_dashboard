"""
ml_service/app.py
━━━━━━━━━━━━━━━━━
Python ML microservice — Flask REST API.

Exposes trajectory prediction, collision detection, and
AI debris detection as HTTP endpoints.

The Node.js backend calls this service.
Runs on port 5002 (separate from the Node backend on 5001).

Endpoints:
  GET  /health                  — service health check
  POST /trajectory/predict      — physics trajectory prediction
  POST /collision/analyse       — conjunction analysis
  POST /debris/detect           — AI debris detection (optional)

Run:
    cd ml_service
    python app.py
"""

import sys
import os
import time
import json
import traceback
from pathlib import Path

from flask import Flask, request, jsonify
from flask_cors import CORS

# ── Add parent dirs to path so we can import trajectory modules ──
ML_DIR         = Path(__file__).resolve().parent
PROJECT_ROOT   = ML_DIR.parent
TRAJECTORY_DIR = PROJECT_ROOT / "trajectory"
AI_MODEL_DIR   = PROJECT_ROOT / "ai_model"

for p in [str(PROJECT_ROOT), str(TRAJECTORY_DIR), str(AI_MODEL_DIR)]:
    if p not in sys.path:
        sys.path.insert(0, p)

app = Flask(__name__)
CORS(app)   # Allow cross-origin requests from Node.js backend

# ── Module availability flags ─────────────────────────
TRAJECTORY_OK = False
AI_MODEL_OK   = False

try:
    from trajectory.physics_predictor import (
        SpaceObject, OrbitalPropagator,
        create_circular_orbit_object, orbital_period
    )
    from trajectory.collision_detector import CollisionDetector, RiskLevel
    from trajectory.config import M_TO_KM, EARTH_RADIUS
    import numpy as np
    TRAJECTORY_OK = True
    print("✅ Trajectory module loaded")
except Exception as e:
    print(f"⚠️  Trajectory module unavailable: {e}")
    import numpy as np

try:
    from ai_model.src.inference import SpaceDebrisDetector
    AI_DETECTOR = SpaceDebrisDetector(conf_thres=0.35)
    AI_MODEL_OK = True
    print("✅ AI detection module loaded")
except Exception as e:
    AI_DETECTOR = None
    print(f"⚠️  AI model unavailable: {e}")


# ══════════════════════════════════════════════════════
# HELPERS
# ══════════════════════════════════════════════════════

def success(data, **kwargs):
    return jsonify({"success": True, "data": data, **kwargs})

def error(msg, code=400):
    return jsonify({"success": False, "error": msg}), code

def vec3(d, keys):
    """Extract a 3-element numpy array from a dict."""
    try:
        return np.array([float(d[k]) for k in keys])
    except (KeyError, TypeError, ValueError) as e:
        raise ValueError(f"Missing or invalid fields {keys}: {e}")


# ══════════════════════════════════════════════════════
# ROUTES
# ══════════════════════════════════════════════════════

@app.route("/health", methods=["GET"])
def health():
    """Health check — confirms service is running."""
    return success({
        "service":      "Space ML Service",
        "status":       "ok",
        "trajectory":   TRAJECTORY_OK,
        "ai_detection": AI_MODEL_OK,
        "timestamp":    time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    })


# ── TRAJECTORY PREDICTION ─────────────────────────────

@app.route("/trajectory/predict", methods=["POST"])
def predict_trajectory():
    """
    Predict future orbital trajectory using RK4 physics.

    Request body:
    {
      "name": "SAT-ALPHA-7",
      "position": { "x": 6921000, "y": 0, "z": 0 },
      "velocity": { "vx": 0, "vy": 7599, "vz": 0 },
      "steps": 540,
      "dt": 10
    }

    All values in metres and metres/second.

    Response:
    {
      "success": true,
      "data": {
        "object": "SAT-ALPHA-7",
        "duration_hours": 1.5,
        "n_points": 90,
        "trajectory": [
          { "t": 0, "x": 6921000, "y": 0, "z": 0,
            "vx": 0, "vy": 7599, "vz": 0, "alt_km": 549.6 },
          ...
        ]
      }
    }
    """
    if not TRAJECTORY_OK:
        return error("Trajectory module not available", 503)

    body = request.get_json(silent=True) or {}

    try:
        name = body.get("name", "OBJECT")
        pos  = vec3(body.get("position", {}), ["x", "y", "z"])
        vel  = vec3(body.get("velocity", {}), ["vx", "vy", "vz"])
        steps      = int(body.get("steps", 540))
        dt         = float(body.get("dt", 10))
        save_every = int(body.get("save_every", 6))

        # Cap steps to avoid timeout
        steps = min(steps, 54000)

        obj = SpaceObject(name=name, position=pos, velocity=vel)

        propagator = OrbitalPropagator(include_j2=True)
        result     = propagator.propagate(obj, steps=steps, dt=dt,
                                          save_every=save_every)

        # Build trajectory list (subsample to max 200 points for JSON size)
        n     = len(result.times)
        step  = max(1, n // 200)
        idxs  = range(0, n, step)

        trajectory = [
            {
                "t":      round(float(result.times[i]), 1),
                "x":      round(float(result.positions[i, 0]), 1),
                "y":      round(float(result.positions[i, 1]), 1),
                "z":      round(float(result.positions[i, 2]), 1),
                "vx":     round(float(result.velocities[i, 0]), 3),
                "vy":     round(float(result.velocities[i, 1]), 3),
                "vz":     round(float(result.velocities[i, 2]), 3),
                "alt_km": round(float(result.altitudes_km[i]), 3),
            }
            for i in idxs
        ]

        return success({
            "object":         name,
            "duration_hours": round(result.duration_hours, 3),
            "n_points":       len(trajectory),
            "trajectory":     trajectory,
        })

    except ValueError as e:
        return error(str(e))
    except Exception as e:
        traceback.print_exc()
        return error(f"Prediction failed: {str(e)}", 500)


# ── COLLISION ANALYSIS ────────────────────────────────

@app.route("/collision/analyse", methods=["POST"])
def analyse_collision():
    """
    Run conjunction analysis for multiple space objects.

    Request body:
    {
      "objects": [
        {
          "name": "SAT-ALPHA-7",
          "position": { "x": 6921000, "y": 0,      "z": 0    },
          "velocity": { "vx": 0,      "vy": 7599.0, "vz": 0   }
        },
        {
          "name": "DEBRIS-4521",
          "position": { "x": -6768000, "y": -842000, "z": 562000 },
          "velocity": { "vx": -256,    "vy": 7585,   "vz": 187  }
        }
      ],
      "steps": 2160,
      "uncertainty_m": 300
    }

    Response:
    {
      "success": true,
      "data": {
        "conjunctions": [
          {
            "object_a": "SAT-ALPHA-7",
            "object_b": "DEBRIS-4521",
            "risk_level": "HIGH",
            "miss_distance_km": 0.847,
            "collision_probability_pct": 0.0023,
            "tca_minutes": 34.2,
            "relative_speed_kms": 1.243
          }
        ],
        "safe_pairs": ["SAT-ALPHA-7 ↔ DEBRIS-1199"],
        "highest_risk": "HIGH"
      }
    }
    """
    if not TRAJECTORY_OK:
        return error("Trajectory module not available", 503)

    body = request.get_json(silent=True) or {}

    try:
        raw_objects  = body.get("objects", [])
        steps        = min(int(body.get("steps", 2160)), 21600)
        uncertainty  = float(body.get("uncertainty_m", 300.0))
        dt           = float(body.get("dt", 10))

        if len(raw_objects) < 2:
            return error("Need at least 2 objects")

        # Build SpaceObject list
        space_objects = []
        for o in raw_objects:
            pos = vec3(o.get("position", {}), ["x", "y", "z"])
            vel = vec3(o.get("velocity", {}), ["vx", "vy", "vz"])
            space_objects.append(SpaceObject(
                name=o.get("name", f"OBJ-{len(space_objects)}"),
                position=pos, velocity=vel
            ))

        # Propagate
        propagator   = OrbitalPropagator(include_j2=True)
        trajectories = {}
        for obj in space_objects:
            trajectories[obj.name] = propagator.propagate(
                obj, steps=steps, dt=dt, save_every=6
            )

        # Detect conjunctions
        detector    = CollisionDetector(position_uncertainty_m=uncertainty)
        report      = detector.analyse(trajectories)

        # Format conjunctions
        conjunctions = []
        safe_pairs   = []

        names = list(trajectories.keys())
        for i in range(len(names)):
            for j in range(i+1, len(names)):
                na, nb = names[i], names[j]
                event  = detector.analyse_pair(trajectories[na], trajectories[nb])
                if event:
                    conjunctions.append({
                        "object_a":                  event.object_a,
                        "object_b":                  event.object_b,
                        "risk_level":                event.risk_level.value,
                        "miss_distance_km":          round(event.miss_distance_km, 4),
                        "collision_probability_pct": round(event.collision_prob * 100, 6),
                        "tca_minutes":               round(event.tca_minutes, 2),
                        "relative_speed_kms":        round(event.relative_speed_ms / 1000, 4),
                        "position_a_tca":            event.position_a_tca.tolist(),
                        "position_b_tca":            event.position_b_tca.tolist(),
                    })
                else:
                    safe_pairs.append(f"{na} ↔ {nb}")

        highest = (
            min(conjunctions, key=lambda c: c["miss_distance_km"])["risk_level"]
            if conjunctions else "SAFE"
        )

        return success({
            "conjunctions":    conjunctions,
            "safe_pairs":      safe_pairs,
            "highest_risk":    highest,
            "objects_checked": names,
            "sim_hours":       round(steps * dt / 3600, 2),
        })

    except ValueError as e:
        return error(str(e))
    except Exception as e:
        traceback.print_exc()
        return error(f"Collision analysis failed: {str(e)}", 500)


# ── AI DEBRIS DETECTION ───────────────────────────────

@app.route("/debris/detect", methods=["POST"])
def detect_debris():
    """
    Run YOLOv8 debris detection on an uploaded image.

    Request: multipart/form-data with field 'image' (JPG/PNG file)
    OR JSON body with base64 encoded image:
    { "image_b64": "<base64 string>" }

    Response:
    {
      "success": true,
      "data": {
        "detections": [
          {
            "class_name": "debris_large",
            "confidence": 0.891,
            "bbox": { "x1":234,"y1":156,"x2":316,"y2":194 }
          }
        ],
        "count": 1,
        "risk": { "score": 42.3, "level": "High" }
      }
    }
    """
    if not AI_MODEL_OK or AI_DETECTOR is None:
        return error("AI detection model not available", 503)

    try:
        import cv2
        import base64

        # ── Decode image from request ──────────────────
        if request.content_type and "multipart" in request.content_type:
            f    = request.files.get("image")
            if f is None:
                return error("No image file in request")
            buf  = np.frombuffer(f.read(), np.uint8)
            img  = cv2.imdecode(buf, cv2.IMREAD_COLOR)
        else:
            body    = request.get_json(silent=True) or {}
            b64_str = body.get("image_b64", "")
            if not b64_str:
                return error("No image data provided")
            buf  = np.frombuffer(base64.b64decode(b64_str), np.uint8)
            img  = cv2.imdecode(buf, cv2.IMREAD_COLOR)

        if img is None:
            return error("Could not decode image")

        # ── Run detection ──────────────────────────────
        from ai_model.src.utils import compute_risk_score
        detections = AI_DETECTOR.detect(img)
        risk       = compute_risk_score(detections, img.shape[1], img.shape[0])

        return success({
            "detections": detections,
            "count":      len(detections),
            "risk":       risk,
            "image_size": {"width": img.shape[1], "height": img.shape[0]},
        })

    except Exception as e:
        traceback.print_exc()
        return error(f"Detection failed: {str(e)}", 500)


# ══════════════════════════════════════════════════════
# ERROR HANDLERS
# ══════════════════════════════════════════════════════

@app.errorhandler(404)
def not_found(_):
    return error(f"Route not found", 404)

@app.errorhandler(405)
def method_not_allowed(_):
    return error("Method not allowed", 405)

@app.errorhandler(500)
def internal_error(e):
    return error(f"Internal server error: {str(e)}", 500)


# ══════════════════════════════════════════════════════
# STARTUP
# ══════════════════════════════════════════════════════

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--port",  default=5002, type=int)
    parser.add_argument("--host",  default="0.0.0.0")
    parser.add_argument("--debug", action="store_true")
    args = parser.parse_args()

    print(f"""
╔══════════════════════════════════════════════════╗
║        🐍 SPACE ML SERVICE — STARTING            ║
╠══════════════════════════════════════════════════╣
║  Port        : {args.port:<33}║
║  Trajectory  : {"✅ Ready" if TRAJECTORY_OK else "❌ Unavailable":<33}║
║  AI Model    : {"✅ Ready" if AI_MODEL_OK   else "❌ Unavailable":<33}║
╚══════════════════════════════════════════════════╝
    """)

    app.run(host=args.host, port=args.port, debug=args.debug)