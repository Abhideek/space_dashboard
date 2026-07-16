"""
src/api_bridge.py
━━━━━━━━━━━━━━━━━
Connects the AI inference engine to the Node.js backend.

Runs as a standalone process that:
  1. Watches a folder for new images (or accepts HTTP POST requests)
  2. Runs the debris detector on each image
  3. POSTs results to the Node.js backend via REST API
  4. Optionally creates Alert records for high-risk detections

Run:
    python src/api_bridge.py

    # With custom backend URL
    python src/api_bridge.py --api http://localhost:5001 --watch data/incoming/
"""

import argparse
import json
import sys
import time
import requests
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from src.inference import SpaceDebrisDetector
from src.utils     import compute_risk_score


BACKEND_URL = "http://localhost:5001"
WATCH_DIR   = ROOT / "data" / "incoming"
POLL_SEC    = 2.0       # How often to check for new images


class AIBridge:
    """Watches for new images and sends detections to the backend."""

    def __init__(self, api_url: str, detector: SpaceDebrisDetector):
        self.api_url  = api_url.rstrip("/")
        self.detector = detector
        self.processed = set()   # Track already-processed files

    def process_image(self, image_path: Path) -> dict:
        """Run detection and send results to backend."""
        import cv2

        img        = cv2.imread(str(image_path))
        if img is None:
            return {"error": f"Cannot load {image_path}"}

        detections = self.detector.detect(img)
        risk       = compute_risk_score(detections, img.shape[1], img.shape[0])

        payload = {
            "source":     image_path.name,
            "detections": detections,
            "risk":       risk,
            "timestamp":  time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        }

        # ── POST detections to backend ────────────────────
        try:
            res = requests.post(
                f"{self.api_url}/api/debris/bulk",
                json=self._detections_to_debris(detections),
                timeout=5,
            )
            if res.ok:
                print(f"  ✅ Posted {len(detections)} detections to backend")
            else:
                print(f"  ⚠️  Backend returned {res.status_code}: {res.text[:80]}")
        except requests.RequestException as e:
            print(f"  ❌ Backend unreachable: {e}")

        # ── Create alert if high risk ─────────────────────
        if risk["level"] in ("High", "Critical"):
            try:
                alert_payload = {
                    "title":    f"AI Detection: {risk['level']} Risk",
                    "message":  (f"Debris detector found {len(detections)} objects "
                                 f"in {image_path.name}. Risk score: {risk['score']:.1f}"),
                    "severity": risk["level"],
                    "category": "Collision",
                }
                requests.post(f"{self.api_url}/api/alerts", json=alert_payload, timeout=5)
                print(f"  🚨 Alert created: {risk['level']} risk ({risk['score']:.1f})")
            except requests.RequestException:
                pass

        return payload

    def _detections_to_debris(self, detections: list[dict]) -> list[dict]:
        """Convert AI detections → backend Debris schema."""
        result = []
        for i, d in enumerate(detections):
            if d["class_id"] == 2:   # Skip satellites
                continue
            result.append({
                "debrisId":          f"AI-{int(time.time())}-{i:03d}",
                "size":              "Large" if d["class_id"] == 1 else "Small",
                "riskLevel":         "High" if d["confidence"] > 0.7 else "Medium",
                "position": {
                    "latitude":  d["bbox_normalised"]["yc"] * 180 - 90,
                    "longitude": d["bbox_normalised"]["xc"] * 360 - 180,
                    "altitude":  500 + d["bbox"]["y_center"] * 0.1,
                },
                "velocity":          {"speed": 7.5, "direction": 180},
                "closestApproachKm": round((1 - d["confidence"]) * 50, 2),
                "origin":            "AI Detection",
            })
        return result

    def watch(self, watch_dir: Path):
        """Poll a directory for new images and process them."""
        watch_dir.mkdir(parents=True, exist_ok=True)
        print(f"\n👁  Watching: {watch_dir}")
        print(f"   Backend : {self.api_url}")
        print(f"   Poll    : every {POLL_SEC}s")
        print("   Press Ctrl+C to stop\n")

        while True:
            images = list(watch_dir.glob("*.jpg")) + list(watch_dir.glob("*.png"))
            new    = [p for p in images if str(p) not in self.processed]

            for img_path in new:
                print(f"\n📸 New image: {img_path.name}")
                try:
                    result = self.process_image(img_path)
                    self.processed.add(str(img_path))
                    print(f"   Detections: {result.get('detections', []) and len(result['detections'])}")
                    print(f"   Risk:       {result.get('risk', {}).get('level', 'N/A')}")
                except Exception as e:
                    print(f"   Error: {e}")

            time.sleep(POLL_SEC)


def main():
    parser = argparse.ArgumentParser(description="AI → Backend bridge")
    parser.add_argument("--api",     default=BACKEND_URL,  help="Backend API URL")
    parser.add_argument("--watch",   default=str(WATCH_DIR), help="Folder to watch")
    parser.add_argument("--weights", default=None,          help="Model weights path")
    parser.add_argument("--conf",    default=0.35, type=float)
    args = parser.parse_args()

    detector = SpaceDebrisDetector(
        weights    = args.weights,
        conf_thres = args.conf,
    )
    bridge = AIBridge(api_url=args.api, detector=detector)
    bridge.watch(Path(args.watch))


if __name__ == "__main__":
    main()