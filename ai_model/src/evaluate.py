"""
src/evaluate.py
━━━━━━━━━━━━━━━
Evaluate trained model performance on the validation set.

Metrics computed:
  • mAP50    — mean Average Precision at IoU=0.50
  • mAP50-95 — mAP averaged over IoU thresholds 0.50–0.95
  • Precision — TP / (TP + FP)
  • Recall    — TP / (TP + FN)
  • F1-Score  — 2 * P * R / (P + R)
  • Per-class breakdown

Also generates:
  • Confusion matrix
  • Precision-Recall curve
  • F1 vs confidence curve

Run:
    python src/evaluate.py
    python src/evaluate.py --weights outputs/debris_detector/weights/best.pt
"""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))


def evaluate(weights: str = None, split: str = "val"):
    """Run full evaluation on the validation set."""
    from ultralytics import YOLO

    data_yaml = ROOT / "config" / "dataset.yaml"

    if weights is None:
        best = ROOT / "outputs" / "debris_detector" / "weights" / "best.pt"
        weights = str(best) if best.exists() else "yolov8n.pt"

    print(f"\n📊 Evaluating: {weights}")
    print(f"   Dataset:    {data_yaml}")
    print(f"   Split:      {split}\n")

    model   = YOLO(weights)
    metrics = model.val(
        data     = str(data_yaml),
        split    = split,
        imgsz    = 640,
        conf     = 0.001,   # Low threshold to compute full PR curve
        iou      = 0.6,
        plots    = True,
        save_json = True,
        project  = str(ROOT / "outputs"),
        name     = "evaluation",
        verbose  = True,
    )

    # ── Print summary ─────────────────────────────────────
    class_names = ["debris_small", "debris_large", "satellite"]

    print(f"\n{'═'*55}")
    print(f"  EVALUATION RESULTS")
    print(f"{'═'*55}")
    print(f"  {'Metric':<25} {'Value':>10}")
    print(f"  {'-'*35}")
    print(f"  {'mAP@50':<25} {metrics.box.map50:>10.4f}")
    print(f"  {'mAP@50-95':<25} {metrics.box.map:>10.4f}")
    print(f"  {'Precision (mean)':<25} {metrics.box.mp:>10.4f}")
    print(f"  {'Recall (mean)':<25} {metrics.box.mr:>10.4f}")
    print(f"{'═'*55}")
    print(f"\n  Per-Class mAP@50:")
    print(f"  {'-'*35}")
    for i, (name, ap) in enumerate(zip(class_names, metrics.box.ap50)):
        print(f"  {name:<25} {ap:>10.4f}")
    print(f"{'═'*55}")
    print(f"\n  Plots saved → outputs/evaluation/")
    print(f"  JSON saved  → outputs/evaluation/predictions.json")

    return metrics


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--weights", default=None)
    parser.add_argument("--split",   default="val")
    args = parser.parse_args()
    evaluate(args.weights, args.split)