"""
src/utils.py
━━━━━━━━━━━━
Shared utility functions used across the pipeline.
"""

import json
import time
from pathlib import Path
import cv2
import numpy as np


# ── IoU ────────────────────────────────────────────────

def compute_iou(box1: list, box2: list) -> float:
    """
    Compute Intersection-over-Union of two bounding boxes.
    Boxes in format [x1, y1, x2, y2].
    """
    x1 = max(box1[0], box2[0])
    y1 = max(box1[1], box2[1])
    x2 = min(box1[2], box2[2])
    y2 = min(box1[3], box2[3])

    inter = max(0, x2 - x1) * max(0, y2 - y1)
    area1 = (box1[2] - box1[0]) * (box1[3] - box1[1])
    area2 = (box2[2] - box2[0]) * (box2[3] - box2[1])
    union = area1 + area2 - inter

    return inter / union if union > 0 else 0.0


# ── Risk scoring ────────────────────────────────────────

def compute_risk_score(detections: list[dict], img_w: int, img_h: int) -> dict:
    """
    Compute an overall risk score from detections.
    Returns a risk assessment dict for the API.

    Risk factors:
    - Number of large debris objects (weight: 0.5)
    - Number of small debris objects (weight: 0.2)
    - Average confidence of high-class detections (weight: 0.3)
    - Proximity to image centre (simulates proximity to satellite)
    """
    if not detections:
        return {"score": 0.0, "level": "Low", "factor_count": 0}

    cx_img, cy_img = img_w / 2, img_h / 2
    score = 0.0

    for det in detections:
        b = det["bbox"]
        conf = det["confidence"]

        # Base score by class
        if det["class_id"] == 1:      # large debris
            base = 0.5
        elif det["class_id"] == 0:    # small debris
            base = 0.2
        else:                          # satellite
            base = 0.05

        # Proximity factor (closer to centre = higher risk)
        dx  = abs(b["x_center"] - cx_img) / cx_img
        dy  = abs(b["y_center"] - cy_img) / cy_img
        prox = 1.0 - ((dx + dy) / 2)   # 1.0 = dead centre

        score += base * conf * (0.5 + 0.5 * prox)

    score = min(100.0, score * 100)

    level = ("Critical" if score > 60
             else "High"   if score > 30
             else "Medium" if score > 10
             else "Low")

    return {
        "score":        round(score, 2),
        "level":        level,
        "factor_count": len(detections),
    }


# ── Visualisation ───────────────────────────────────────

def save_detection_grid(images: list, titles: list, output_path: str,
                        cols: int = 4):
    """Save a grid of detection result images."""
    import matplotlib.pyplot as plt
    import matplotlib.patches as patches

    rows = (len(images) + cols - 1) // cols
    fig, axes = plt.subplots(rows, cols, figsize=(cols * 4, rows * 4))
    fig.patch.set_facecolor("#020b18")

    axes = axes.flatten() if rows > 1 else [axes] if cols == 1 else axes

    for i, (img, title) in enumerate(zip(images, titles)):
        ax = axes[i]
        rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        ax.imshow(rgb)
        ax.set_title(title, color="cyan", fontsize=8)
        ax.axis("off")

    for j in range(len(images), len(axes)):
        axes[j].set_visible(False)

    plt.tight_layout()
    plt.savefig(output_path, dpi=100, bbox_inches="tight",
                facecolor=fig.get_facecolor())
    plt.close()
    print(f"Grid saved: {output_path}")


# ── Benchmarking ────────────────────────────────────────

class Timer:
    """Simple context manager for timing code blocks."""

    def __init__(self, label=""):
        self.label = label

    def __enter__(self):
        self.start = time.perf_counter()
        return self

    def __exit__(self, *_):
        self.elapsed_ms = (time.perf_counter() - self.start) * 1000
        if self.label:
            print(f"⏱  {self.label}: {self.elapsed_ms:.1f} ms")


# ── Label validation ────────────────────────────────────

def validate_label_file(label_path: Path, num_classes: int = 3) -> list[str]:
    """
    Validate a YOLO format label file.
    Returns list of error strings (empty = file is valid).
    """
    errors = []
    text   = label_path.read_text().strip()

    if not text:
        return []   # Empty file = image with no objects (valid)

    for lineno, line in enumerate(text.splitlines(), 1):
        parts = line.strip().split()
        if len(parts) != 5:
            errors.append(f"Line {lineno}: expected 5 values, got {len(parts)}")
            continue

        cls_id = int(parts[0])
        vals   = list(map(float, parts[1:]))

        if cls_id < 0 or cls_id >= num_classes:
            errors.append(f"Line {lineno}: invalid class id {cls_id}")

        for v in vals:
            if not (0.0 <= v <= 1.0):
                errors.append(f"Line {lineno}: value {v} out of [0,1] range")

    return errors


def validate_dataset(data_dir: Path, num_classes: int = 3) -> dict:
    """Validate entire dataset and report issues."""
    report = {"valid": 0, "invalid": 0, "empty": 0, "errors": []}

    for split in ["train", "val"]:
        label_dir = data_dir / "labels" / split
        if not label_dir.exists():
            continue
        for lf in label_dir.glob("*.txt"):
            errs = validate_label_file(lf, num_classes)
            if errs:
                report["invalid"] += 1
                report["errors"].extend([f"{lf.name}: {e}" for e in errs])
            elif lf.stat().st_size == 0:
                report["empty"] += 1
            else:
                report["valid"] += 1

    print(f"Dataset validation: {report['valid']} valid, "
          f"{report['invalid']} invalid, {report['empty']} empty")
    if report["errors"]:
        print("Errors found:")
        for e in report["errors"][:10]:
            print(f"  {e}")

    return report