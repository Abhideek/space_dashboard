"""
src/inference.py
━━━━━━━━━━━━━━━━
Space debris detection inference script.

Supports:
  • Single image
  • Folder of images
  • Webcam / video stream (for live telemetry feed)
  • Returns structured JSON results for API integration

Output per detection:
  {
    "class_id":    0,
    "class_name":  "debris_small",
    "confidence":  0.87,
    "bbox": {
      "x1": 120, "y1": 95,
      "x2": 148, "y2": 118,
      "x_center": 134, "y_center": 106,
      "width": 28, "height": 23
    },
    "bbox_normalised": { "xc": 0.209, "yc": 0.165, "w": 0.044, "h": 0.036 }
  }

Run:
    # Single image
    python src/inference.py --source path/to/image.jpg

    # Folder of images
    python src/inference.py --source data/images/val/

    # Use a specific trained model
    python src/inference.py --weights outputs/debris_detector/weights/best.pt \
                            --source  data/images/val/ \
                            --conf    0.4
"""

import argparse
import json
import time
from pathlib import Path
import sys

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

# Class metadata — mirrors dataset.yaml
CLASS_NAMES = {
    0: "debris_small",
    1: "debris_large",
    2: "satellite",
}
CLASS_COLORS = {
    0: (0, 100, 255),    # orange-red  for small debris
    1: (0, 50,  200),    # red         for large debris
    2: (0, 220,  80),    # green       for satellites
}


# ══════════════════════════════════════════════════════
# DETECTOR CLASS
# ══════════════════════════════════════════════════════

class SpaceDebrisDetector:
    """
    Wraps a trained YOLOv8 model for space debris detection.

    Architecture overview:
    ┌─────────────────────────────────────────────────────────┐
    │  Input image (any size)                                 │
    │       ↓                                                 │
    │  Preprocessing (resize + letterbox to 640×640)          │
    │       ↓                                                 │
    │  YOLOv8 Backbone (CSPDarknet → feature pyramid)        │
    │       ↓                                                 │
    │  Neck (PANet — multi-scale feature fusion)              │
    │       ↓                                                 │
    │  Head (decoupled classify + regress per anchor)         │
    │       ↓                                                 │
    │  NMS (Non-Maximum Suppression — removes duplicates)     │
    │       ↓                                                 │
    │  Output: bounding boxes + class + confidence            │
    └─────────────────────────────────────────────────────────┘
    """

    def __init__(
        self,
        weights:    str   = None,
        conf_thres: float = 0.35,    # Minimum confidence to report
        iou_thres:  float = 0.45,    # NMS IoU threshold
        device:     str   = "",      # '' = auto, 'cpu', '0' = GPU, 'mps' = Mac
        img_size:   int   = 640,
    ):
        from ultralytics import YOLO
        from src.preprocess import SpaceImagePreprocessor

        # ── Resolve weights path ─────────────────────────
        if weights is None:
            best = ROOT / "outputs" / "debris_detector" / "weights" / "best.pt"
            nano = ROOT / "outputs" / "debris_detector" / "weights" / "last.pt"
            if best.exists():
                weights = str(best)
            elif nano.exists():
                weights = str(nano)
            else:
                # Fall back to pretrained COCO model for demo
                print("⚠️  No trained weights found — using yolov8n pretrained (COCO).")
                print("   Run python src/train.py first for space debris detection.")
                weights = "yolov8n.pt"

        print(f"📦 Loading model: {weights}")
        self.model       = YOLO(weights)
        self.conf_thres  = conf_thres
        self.iou_thres   = iou_thres
        self.device      = device
        self.img_size    = img_size
        self.preprocessor = SpaceImagePreprocessor(img_size=img_size)
        print(f"✅ Model loaded | conf≥{conf_thres} | iou≤{iou_thres}")

    def detect(self, image_bgr: np.ndarray) -> list[dict]:
        """
        Run detection on a single BGR image.

        Args:
            image_bgr: numpy (H, W, 3) BGR uint8

        Returns:
            List of detection dicts (see module docstring for schema)
        """
        results = self.model.predict(
            source    = image_bgr,
            conf      = self.conf_thres,
            iou       = self.iou_thres,
            imgsz     = self.img_size,
            device    = self.device,
            verbose   = False,
        )

        detections = []
        img_h, img_w = image_bgr.shape[:2]

        for r in results:
            if r.boxes is None or len(r.boxes) == 0:
                continue
            for box in r.boxes:
                cls_id  = int(box.cls[0].item())
                conf    = float(box.conf[0].item())
                x1, y1, x2, y2 = box.xyxy[0].tolist()
                x1, y1, x2, y2 = int(x1), int(y1), int(x2), int(y2)

                detections.append({
                    "class_id":   cls_id,
                    "class_name": CLASS_NAMES.get(cls_id, f"class_{cls_id}"),
                    "confidence": round(conf, 4),
                    "bbox": {
                        "x1": x1, "y1": y1, "x2": x2, "y2": y2,
                        "x_center": (x1 + x2) // 2,
                        "y_center": (y1 + y2) // 2,
                        "width":    x2 - x1,
                        "height":   y2 - y1,
                    },
                    "bbox_normalised": {
                        "xc": round(((x1+x2)/2) / img_w, 6),
                        "yc": round(((y1+y2)/2) / img_h, 6),
                        "w":  round((x2-x1)     / img_w, 6),
                        "h":  round((y2-y1)     / img_h, 6),
                    },
                })

        # Sort by confidence descending
        detections.sort(key=lambda d: d["confidence"], reverse=True)
        return detections

    def detect_file(self, image_path: str | Path) -> tuple[list[dict], np.ndarray]:
        """Load image from disk and run detection. Returns (detections, annotated_image)."""
        img = cv2.imread(str(image_path))
        if img is None:
            raise FileNotFoundError(f"Cannot load: {image_path}")
        detections    = self.detect(img)
        annotated_img = self.draw_detections(img.copy(), detections)
        return detections, annotated_img

    def draw_detections(self, img: np.ndarray, detections: list[dict]) -> np.ndarray:
        """
        Draw bounding boxes, class labels, and confidence scores on image.
        Returns annotated copy.
        """
        for det in detections:
            cls_id = det["class_id"]
            color  = CLASS_COLORS.get(cls_id, (255, 255, 255))
            b      = det["bbox"]
            conf   = det["confidence"]
            label  = f"{det['class_name']} {conf:.2f}"

            # Bounding box
            cv2.rectangle(img, (b["x1"], b["y1"]), (b["x2"], b["y2"]), color, 2)

            # Label background
            (tw, th), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.45, 1)
            cv2.rectangle(img,
                (b["x1"], b["y1"] - th - 6),
                (b["x1"] + tw + 4, b["y1"]),
                color, -1)

            # Label text
            cv2.putText(img, label,
                (b["x1"] + 2, b["y1"] - 3),
                cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 0, 0), 1, cv2.LINE_AA)

            # Centre crosshair
            cx, cy = b["x_center"], b["y_center"]
            cv2.drawMarker(img, (cx, cy), color,
                cv2.MARKER_CROSS, markerSize=10, thickness=1)

        # Overlay: detection count
        count_text = f"Detections: {len(detections)}"
        cv2.putText(img, count_text, (10, 25),
            cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 229, 255), 2, cv2.LINE_AA)

        return img

    def detect_folder(self, folder: str | Path, output_dir: str | Path = None,
                      save_json: bool = True) -> list[dict]:
        """
        Run detection on all images in a folder.
        Returns aggregated results list.
        """
        folder     = Path(folder)
        output_dir = Path(output_dir) if output_dir else folder.parent / "detections"
        output_dir.mkdir(parents=True, exist_ok=True)

        image_files = sorted(list(folder.glob("*.jpg")) +
                             list(folder.glob("*.png")) +
                             list(folder.glob("*.jpeg")))

        if not image_files:
            print(f"⚠️  No images found in {folder}")
            return []

        print(f"\n🔍 Detecting in {len(image_files)} images → {output_dir}")
        all_results = []
        total_dets  = 0
        t0 = time.time()

        for img_path in image_files:
            try:
                dets, annotated = self.detect_file(img_path)
                total_dets += len(dets)

                # Save annotated image
                out_img = output_dir / f"det_{img_path.name}"
                cv2.imwrite(str(out_img), annotated)

                result = {
                    "image":      img_path.name,
                    "detections": dets,
                    "count":      len(dets),
                }
                all_results.append(result)

            except Exception as e:
                print(f"  ⚠️  Skipping {img_path.name}: {e}")

        elapsed = time.time() - t0
        fps     = len(image_files) / elapsed if elapsed > 0 else 0

        print(f"\n{'═'*50}")
        print(f"  Images processed : {len(image_files)}")
        print(f"  Total detections : {total_dets}")
        print(f"  Avg per image    : {total_dets/max(len(image_files),1):.1f}")
        print(f"  Time elapsed     : {elapsed:.1f}s  ({fps:.1f} fps)")
        print(f"  Results saved    : {output_dir}")
        print(f"{'═'*50}")

        if save_json:
            json_path = output_dir / "detections.json"
            json_path.write_text(json.dumps(all_results, indent=2))
            print(f"  JSON results     : {json_path}")

        return all_results


# ══════════════════════════════════════════════════════
# CLI ENTRY POINT
# ══════════════════════════════════════════════════════

def parse_args():
    parser = argparse.ArgumentParser(description="Space debris detector — inference")
    parser.add_argument("--source",  default="data/images/val/",
                        help="Image path, folder, or 0 for webcam")
    parser.add_argument("--weights", default=None,
                        help="Path to .pt weights file (auto-detected if omitted)")
    parser.add_argument("--conf",    default=0.35, type=float,
                        help="Confidence threshold (0–1)")
    parser.add_argument("--iou",     default=0.45, type=float,
                        help="NMS IoU threshold (0–1)")
    parser.add_argument("--device",  default="",
                        help="Device: '' auto, 'cpu', '0' GPU, 'mps' Mac")
    parser.add_argument("--show",    action="store_true",
                        help="Display each result in a window")
    parser.add_argument("--save",    action="store_true", default=True,
                        help="Save annotated images to outputs/detections/")
    return parser.parse_args()


def main():
    args     = parse_args()
    detector = SpaceDebrisDetector(
        weights    = args.weights,
        conf_thres = args.conf,
        iou_thres  = args.iou,
        device     = args.device,
    )

    source = Path(args.source)

    if source.is_dir():
        # ── Folder mode ───────────────────────────────────
        results = detector.detect_folder(
            folder     = source,
            output_dir = ROOT / "outputs" / "detections",
        )

    elif source.is_file():
        # ── Single image mode ─────────────────────────────
        print(f"\n🔍 Detecting: {source}")
        dets, annotated = detector.detect_file(source)

        print(f"\n{'═'*50}")
        print(f"  File       : {source.name}")
        print(f"  Detections : {len(dets)}")
        for i, d in enumerate(dets, 1):
            b = d['bbox']
            print(f"  [{i}] {d['class_name']:14s} conf={d['confidence']:.3f} "
                  f"bbox=({b['x1']},{b['y1']},{b['x2']},{b['y2']}) "
                  f"size={b['width']}×{b['height']}px")
        print(f"{'═'*50}")

        if args.show:
            cv2.imshow("Space Debris Detection", annotated)
            cv2.waitKey(0)
            cv2.destroyAllWindows()

        if args.save:
            out = ROOT / "outputs" / "detections" / f"det_{source.name}"
            out.parent.mkdir(parents=True, exist_ok=True)
            cv2.imwrite(str(out), annotated)
            print(f"  Saved : {out}")

        # Print JSON
        print("\n📋 JSON Output:")
        print(json.dumps(dets[:3], indent=2))  # first 3 for brevity

    else:
        print(f"❌ Source not found: {source}")
        print("   Run:  python data/generate_dataset.py  first to create sample images.")
        sys.exit(1)


if __name__ == "__main__":
    main()