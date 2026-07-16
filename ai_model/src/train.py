"""
src/train.py
━━━━━━━━━━━━
YOLOv8 training script for space debris detection.

What this script does:
  1. Validates that the dataset exists (generates it if missing)
  2. Loads a pre-trained YOLOv8 backbone (transfer learning)
  3. Fine-tunes it on our space debris dataset
  4. Saves weights, metrics, and plots to outputs/

Model choice — YOLOv8n (nano):
  • Fastest training and inference
  • Good accuracy for objects > 10 px
  • Use yolov8s / yolov8m for better accuracy with more GPU RAM

Run:
    python src/train.py
    python src/train.py --model yolov8s --epochs 100 --batch 32
"""

import argparse
import subprocess
import sys
from pathlib import Path

# ── Add project root to path ───────────────────────────
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))


def ensure_dataset(data_dir: Path):
    """Generate synthetic dataset if images don't exist yet."""
    train_img_dir = data_dir / "images" / "train"
    if train_img_dir.exists() and len(list(train_img_dir.glob("*.jpg"))) > 10:
        print(f"✅ Dataset found: {len(list(train_img_dir.glob('*.jpg')))} train images")
        return

    print("📸 Dataset not found — generating synthetic data...")
    script = ROOT / "data" / "generate_dataset.py"
    result = subprocess.run([sys.executable, str(script)], check=True)
    if result.returncode != 0:
        raise RuntimeError("Dataset generation failed")
    print("✅ Dataset ready")


def train(args):
    """Main training entry point."""
    from ultralytics import YOLO

    # ── Paths ────────────────────────────────────────────
    data_yaml   = ROOT / "config" / "dataset.yaml"
    output_dir  = ROOT / "outputs"
    output_dir.mkdir(exist_ok=True)

    # ── Ensure data exists ────────────────────────────────
    ensure_dataset(ROOT / "data")

    print(f"""
╔══════════════════════════════════════════════════╗
║       SPACE DEBRIS DETECTION — TRAINING          ║
╠══════════════════════════════════════════════════╣
║  Model   : {args.model:<38}║
║  Epochs  : {args.epochs:<38}║
║  Batch   : {args.batch:<38}║
║  ImgSize : {args.imgsz:<38}║
║  Device  : {args.device:<38}║
╚══════════════════════════════════════════════════╝
    """)

    # ── Load model ────────────────────────────────────────
    # Using a pretrained COCO backbone enables transfer learning —
    # the model already knows shapes, edges, and textures.
    # We then fine-tune the detection head on our 3 space classes.
    model = YOLO(f"{args.model}.pt")

    print(f"📦 Loaded: {args.model}.pt (pretrained on COCO)")
    print(f"🔧 Fine-tuning on {data_yaml.name} ...")

    # ── Training configuration ────────────────────────────
    results = model.train(
        data      = str(data_yaml),
        epochs    = args.epochs,
        imgsz     = args.imgsz,
        batch     = args.batch,
        device    = args.device,
        project   = str(output_dir),
        name      = "debris_detector",
        exist_ok  = True,

        # ── Optimiser settings ──────────────────────────
        optimizer = "AdamW",    # Better than SGD for small datasets
        lr0       = 0.001,      # Initial learning rate
        lrf       = 0.01,       # Final LR = lr0 * lrf
        momentum  = 0.937,
        weight_decay = 0.0005,
        warmup_epochs = 3,      # Gradual LR warmup

        # ── Augmentation (critical for small dataset) ────
        # These augmentations simulate real-world variation:
        hsv_h     = 0.015,      # Hue shift (subtle — space has no colour casts)
        hsv_s     = 0.4,        # Saturation jitter
        hsv_v     = 0.6,        # Brightness jitter (day/night side of Earth)
        degrees   = 45.0,       # Rotation (debris tumbles in orbit)
        translate = 0.1,        # Translation
        scale     = 0.5,        # Scale jitter
        shear     = 0.0,
        perspective = 0.0,
        flipud    = 0.5,        # Vertical flip (no up/down in space)
        fliplr    = 0.5,        # Horizontal flip
        mosaic    = 1.0,        # Mosaic augmentation (4 images → 1)
        mixup     = 0.1,        # MixUp augmentation
        copy_paste = 0.0,

        # ── Loss weights ────────────────────────────────
        box  = 7.5,     # Bounding box regression loss
        cls  = 0.5,     # Classification loss
        dfl  = 1.5,     # Distribution focal loss

        # ── Evaluation ──────────────────────────────────
        val       = True,       # Validate after each epoch
        save      = True,       # Save best + last weights
        save_period = 10,       # Checkpoint every N epochs
        plots     = True,       # Generate training curve plots
        verbose   = True,
    )

    # ── Results summary ───────────────────────────────────
    best_weights = output_dir / "debris_detector" / "weights" / "best.pt"

    print(f"""
╔══════════════════════════════════════════════════╗
║              TRAINING COMPLETE ✅                ║
╠══════════════════════════════════════════════════╣
║  Best weights : outputs/debris_detector/         ║
║                 weights/best.pt                  ║
║  Metrics      : outputs/debris_detector/         ║
║                 results.csv                      ║
║  Plots        : outputs/debris_detector/*.png    ║
╚══════════════════════════════════════════════════╝

📊 Final Metrics:
   mAP50    : {results.results_dict.get('metrics/mAP50(B)', 'N/A')}
   mAP50-95 : {results.results_dict.get('metrics/mAP50-95(B)', 'N/A')}
   Precision : {results.results_dict.get('metrics/precision(B)', 'N/A')}
   Recall    : {results.results_dict.get('metrics/recall(B)', 'N/A')}

➡️  Next step:  python src/inference.py --source data/images/val/
    """)

    return str(best_weights)


def parse_args():
    parser = argparse.ArgumentParser(description="Train YOLOv8 space debris detector")
    parser.add_argument("--model",   default="yolov8n",  help="YOLOv8 model size: yolov8n/s/m/l/x")
    parser.add_argument("--epochs",  default=50, type=int, help="Number of training epochs")
    parser.add_argument("--batch",   default=16, type=int, help="Batch size")
    parser.add_argument("--imgsz",   default=640, type=int, help="Input image size")
    parser.add_argument("--device",  default="",  help="Device: '' (auto), 'cpu', '0' (GPU), 'mps' (Mac)")
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    train(args)