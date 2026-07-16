"""
data/generate_dataset.py
━━━━━━━━━━━━━━━━━━━━━━━━
Generates a synthetic space debris dataset for training and validation.

Since real labelled space-debris imagery is classified or paywalled,
we synthesize realistic-looking images:
  • Dark star-field background
  • Gaussian noise (sensor noise simulation)
  • Debris objects: irregular grey fragments, lens flares
  • Satellites: rectangular solar-panel shapes
  • Motion blur on fast-moving debris

Each image is saved as a .jpg and a matching .txt label file
is written in YOLO format.

Run:
    python data/generate_dataset.py
"""

import os
import random
import math
import cv2
import numpy as np
from pathlib import Path
from tqdm import tqdm

# ── Configuration ─────────────────────────────────────
IMG_SIZE    = 640          # square images (YOLOv8 default)
TRAIN_COUNT = 800          # images to generate for training
VAL_COUNT   = 200          # images for validation
MAX_OBJECTS = 6            # max debris/satellite objects per image
RANDOM_SEED = 42

# Class IDs (must match dataset.yaml)
CLASS_DEBRIS_SMALL = 0
CLASS_DEBRIS_LARGE = 1
CLASS_SATELLITE    = 2

random.seed(RANDOM_SEED)
np.random.seed(RANDOM_SEED)


# ══════════════════════════════════════════════════════
# BACKGROUND GENERATORS
# ══════════════════════════════════════════════════════

def make_starfield(size: int = IMG_SIZE) -> np.ndarray:
    """
    Creates a realistic dark space background with:
    - Base black canvas
    - Random star dots (varying brightness)
    - Subtle nebula gradient (optional)
    - Gaussian sensor noise
    """
    img = np.zeros((size, size, 3), dtype=np.uint8)

    # ── Stars ──────────────────────────────────────────
    num_stars = random.randint(150, 400)
    for _ in range(num_stars):
        x = random.randint(0, size - 1)
        y = random.randint(0, size - 1)
        brightness = random.randint(80, 255)
        radius     = random.choice([1, 1, 1, 2])   # most stars are 1px
        cv2.circle(img, (x, y), radius, (brightness, brightness, brightness), -1)

    # ── Bright star with bloom effect ──────────────────
    if random.random() > 0.5:
        sx, sy = random.randint(50, size-50), random.randint(50, size-50)
        for r, alpha in [(12, 0.3), (6, 0.5), (2, 1.0)]:
            overlay = img.copy()
            cv2.circle(overlay, (sx, sy), r, (255, 255, 200), -1)
            cv2.addWeighted(overlay, alpha, img, 1 - alpha, 0, img)

    # ── Nebula colour tint ──────────────────────────────
    if random.random() > 0.6:
        nebula = np.zeros((size, size, 3), dtype=np.float32)
        cx, cy = random.randint(0, size), random.randint(0, size)
        for i in range(size):
            for j in range(size):
                d = math.sqrt((i - cy)**2 + (j - cx)**2)
                v = max(0, 1 - d / (size * 0.6))
                nebula[i, j] = [v * random.uniform(0,15),
                                 v * random.uniform(0,10),
                                 v * random.uniform(0,20)]
        img = np.clip(img.astype(np.float32) + nebula, 0, 255).astype(np.uint8)

    # ── Sensor noise ───────────────────────────────────
    noise = np.random.normal(0, 3, img.shape).astype(np.int16)
    img   = np.clip(img.astype(np.int16) + noise, 0, 255).astype(np.uint8)

    return img


# ══════════════════════════════════════════════════════
# OBJECT DRAWERS
# ══════════════════════════════════════════════════════

def draw_debris_small(img: np.ndarray, cx: int, cy: int) -> tuple:
    """
    Draws a small debris fragment (10–30 px).
    Returns the bounding box (x1, y1, x2, y2).
    """
    size = random.randint(5, 20)
    angle = random.uniform(0, 360)
    color = tuple(random.randint(90, 180) for _ in range(3))

    # Irregular polygon simulating fragment
    num_pts = random.randint(4, 8)
    pts = []
    for i in range(num_pts):
        a = (360 / num_pts) * i + random.uniform(-20, 20)
        r = size * random.uniform(0.5, 1.0)
        pts.append([
            int(cx + r * math.cos(math.radians(a))),
            int(cy + r * math.sin(math.radians(a))),
        ])
    pts = np.array(pts, np.int32)
    cv2.fillPoly(img, [pts], color)

    # Optional motion blur
    if random.random() > 0.5:
        ksize = random.choice([3, 5])
        img_blur = cv2.GaussianBlur(img, (ksize, ksize), 0)
        mask = np.zeros_like(img)
        cv2.fillPoly(mask, [pts], (255, 255, 255))
        img[mask > 0] = img_blur[mask > 0]

    x1, y1 = pts.min(axis=0)
    x2, y2 = pts.max(axis=0)
    return x1, y1, x2, y2


def draw_debris_large(img: np.ndarray, cx: int, cy: int) -> tuple:
    """
    Draws a large debris object (30–90 px) — tumbling rocket body fragment.
    """
    w = random.randint(30, 80)
    h = random.randint(15, 40)
    angle = random.uniform(0, 180)
    color = tuple(random.randint(60, 150) for _ in range(3))

    # Rotated rectangle
    rect  = ((cx, cy), (w, h), angle)
    box   = cv2.boxPoints(rect).astype(np.int32)
    cv2.fillPoly(img, [box], color)

    # Edge highlight (simulate sunlight reflection)
    highlight = tuple(min(255, c + 60) for c in color)
    cv2.polylines(img, [box], True, highlight, 1)

    x1, y1 = box.min(axis=0)
    x2, y2 = box.max(axis=0)
    return x1, y1, x2, y2


def draw_satellite(img: np.ndarray, cx: int, cy: int) -> tuple:
    """
    Draws a simplified satellite shape:
    body (central box) + two solar panels.
    """
    body_w, body_h = random.randint(20, 50), random.randint(15, 35)
    panel_w        = random.randint(30, 60)
    panel_h        = random.randint(8, 14)
    body_color     = (random.randint(150, 220),) * 3
    panel_color    = (40, 100, random.randint(150, 220))  # blue-ish solar panels

    # Body
    bx1, by1 = cx - body_w//2, cy - body_h//2
    bx2, by2 = cx + body_w//2, cy + body_h//2
    cv2.rectangle(img, (bx1, by1), (bx2, by2), body_color, -1)
    cv2.rectangle(img, (bx1, by1), (bx2, by2), (255, 255, 255), 1)

    # Left solar panel
    lx1 = bx1 - panel_w
    ly1, ly2 = cy - panel_h//2, cy + panel_h//2
    cv2.rectangle(img, (lx1, ly1), (bx1, ly2), panel_color, -1)
    cv2.rectangle(img, (lx1, ly1), (bx1, ly2), (100, 180, 255), 1)

    # Right solar panel
    rx2 = bx2 + panel_w
    cv2.rectangle(img, (bx2, ly1), (rx2, ly2), panel_color, -1)
    cv2.rectangle(img, (bx2, ly1), (rx2, ly2), (100, 180, 255), 1)

    x1 = lx1
    x2 = rx2
    y1 = by1
    y2 = by2
    return x1, y1, x2, y2


# ══════════════════════════════════════════════════════
# LABEL WRITER
# ══════════════════════════════════════════════════════

def bbox_to_yolo(x1: int, y1: int, x2: int, y2: int,
                 img_w: int, img_h: int) -> tuple:
    """
    Convert pixel bounding box → normalised YOLO format.
    Returns: (x_center, y_center, width, height) all in [0, 1]
    """
    x_center = ((x1 + x2) / 2) / img_w
    y_center = ((y1 + y2) / 2) / img_h
    width    = (x2 - x1) / img_w
    height   = (y2 - y1) / img_h
    # Clamp to valid range
    x_center = max(0.0, min(1.0, x_center))
    y_center = max(0.0, min(1.0, y_center))
    width    = max(0.001, min(1.0, width))
    height   = max(0.001, min(1.0, height))
    return x_center, y_center, width, height


# ══════════════════════════════════════════════════════
# MAIN GENERATOR
# ══════════════════════════════════════════════════════

def generate_image_and_label(img_path: Path, label_path: Path):
    """Generate one image with random debris and write its YOLO label."""
    img    = make_starfield(IMG_SIZE)
    labels = []

    num_objects = random.randint(1, MAX_OBJECTS)

    for _ in range(num_objects):
        # Random centre position (keep objects away from edges)
        margin = 60
        cx = random.randint(margin, IMG_SIZE - margin)
        cy = random.randint(margin, IMG_SIZE - margin)

        class_id = random.choices(
            [CLASS_DEBRIS_SMALL, CLASS_DEBRIS_LARGE, CLASS_SATELLITE],
            weights=[0.55, 0.30, 0.15]
        )[0]

        if class_id == CLASS_DEBRIS_SMALL:
            x1, y1, x2, y2 = draw_debris_small(img, cx, cy)
        elif class_id == CLASS_DEBRIS_LARGE:
            x1, y1, x2, y2 = draw_debris_large(img, cx, cy)
        else:
            x1, y1, x2, y2 = draw_satellite(img, cx, cy)

        # Clamp bbox to image bounds
        x1, y1 = max(0, x1), max(0, y1)
        x2, y2 = min(IMG_SIZE-1, x2), min(IMG_SIZE-1, y2)

        if x2 <= x1 or y2 <= y1:
            continue   # Skip degenerate boxes

        xc, yc, bw, bh = bbox_to_yolo(x1, y1, x2, y2, IMG_SIZE, IMG_SIZE)
        labels.append(f"{class_id} {xc:.6f} {yc:.6f} {bw:.6f} {bh:.6f}")

    # Save image
    cv2.imwrite(str(img_path), img)

    # Save label (empty file if no valid objects)
    label_path.write_text("\n".join(labels))


def generate_split(split: str, count: int, base_dir: Path):
    """Generate `count` images for a given split (train/val)."""
    img_dir   = base_dir / "images" / split
    label_dir = base_dir / "labels" / split
    img_dir.mkdir(parents=True, exist_ok=True)
    label_dir.mkdir(parents=True, exist_ok=True)

    print(f"\n📸 Generating {count} {split} images...")
    for i in tqdm(range(count), unit="img"):
        name        = f"debris_{split}_{i:05d}"
        img_path    = img_dir   / f"{name}.jpg"
        label_path  = label_dir / f"{name}.txt"
        generate_image_and_label(img_path, label_path)

    print(f"✅ {split}: {count} images → {img_dir}")
    print(f"✅ {split}: {count} labels → {label_dir}")


if __name__ == "__main__":
    base = Path(__file__).parent

    generate_split("train", TRAIN_COUNT, base)
    generate_split("val",   VAL_COUNT,   base)

    print("\n🎉 Dataset generation complete!")
    print(f"   Train: {TRAIN_COUNT} images")
    print(f"   Val:   {VAL_COUNT}   images")
    print(f"\n📂 Dataset structure:")
    print(f"   data/images/train/  ← {TRAIN_COUNT} .jpg files")
    print(f"   data/images/val/    ← {VAL_COUNT}   .jpg files")
    print(f"   data/labels/train/  ← {TRAIN_COUNT} .txt YOLO labels")
    print(f"   data/labels/val/    ← {VAL_COUNT}   .txt YOLO labels")
    print(f"\n➡️  Next step:  python src/train.py")