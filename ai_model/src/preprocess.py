"""
src/preprocess.py
━━━━━━━━━━━━━━━━━
Image preprocessing pipeline for space debris detection.

Applies transforms to raw input images before feeding into YOLOv8:
  1. Resize with letterboxing (preserves aspect ratio)
  2. CLAHE contrast enhancement (for dark space images)
  3. Bilateral noise reduction (preserves debris edges)
  4. Normalise pixel values to [0, 1]
  5. Convert BGR → RGB for PyTorch
"""

import cv2
import numpy as np
from pathlib import Path

IMG_SIZE   = 640
CLAHE_CLIP = 2.0
CLAHE_GRID = (8, 8)


class SpaceImagePreprocessor:
    """
    Full preprocessing pipeline tailored for dark space imagery.

    Usage:
        preprocessor = SpaceImagePreprocessor()
        rgb_float    = preprocessor(bgr_image)
    """

    def __init__(self, img_size=IMG_SIZE, apply_clahe=True, apply_denoise=True):
        self.img_size      = img_size
        self.apply_clahe   = apply_clahe
        self.apply_denoise = apply_denoise
        # CLAHE boosts local contrast without over-brightening stars
        self.clahe = cv2.createCLAHE(clipLimit=CLAHE_CLIP, tileGridSize=CLAHE_GRID)

    def resize(self, img):
        """Letterbox resize — pads with grey to preserve aspect ratio."""
        h, w   = img.shape[:2]
        scale  = self.img_size / max(h, w)
        nw, nh = int(w * scale), int(h * scale)
        resized = cv2.resize(img, (nw, nh), interpolation=cv2.INTER_LINEAR)
        canvas  = np.full((self.img_size, self.img_size, 3), 114, dtype=np.uint8)
        pt, pl  = (self.img_size - nh) // 2, (self.img_size - nw) // 2
        canvas[pt:pt+nh, pl:pl+nw] = resized
        return canvas

    def enhance_contrast(self, img):
        """CLAHE on the L channel of LAB — brightens dark debris edges."""
        lab    = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        return cv2.cvtColor(cv2.merge([self.clahe.apply(l), a, b]), cv2.COLOR_LAB2BGR)

    def denoise(self, img):
        """Bilateral filter — removes sensor noise, keeps sharp debris edges."""
        return cv2.bilateralFilter(img, d=5, sigmaColor=35, sigmaSpace=35)

    def __call__(self, img_bgr):
        """
        Full pipeline: BGR uint8 → RGB float32 [0, 1]

        Args:
            img_bgr: numpy (H, W, 3) BGR uint8
        Returns:
            numpy (img_size, img_size, 3) RGB float32
        """
        img = self.resize(img_bgr)
        if self.apply_clahe:
            img = self.enhance_contrast(img)
        if self.apply_denoise:
            img = self.denoise(img)
        img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        return img.astype(np.float32) / 255.0


def load_image(path):
    """Load image from disk, raise FileNotFoundError if missing."""
    img = cv2.imread(str(path))
    if img is None:
        raise FileNotFoundError(f"Cannot load: {path}")
    return img


def visualise_preprocessing(image_path, save_path=None):
    """Side-by-side pipeline comparison for debugging."""
    import matplotlib.pyplot as plt

    pre      = SpaceImagePreprocessor()
    orig     = load_image(image_path)
    resized  = pre.resize(orig)
    enhanced = pre.enhance_contrast(resized)
    denoised = pre.denoise(enhanced)

    steps = {"Original": orig, "Resized": resized,
             "CLAHE": enhanced, "Denoised": denoised}

    fig, axes = plt.subplots(1, 4, figsize=(16, 4))
    fig.patch.set_facecolor("#020b18")
    fig.suptitle("Preprocessing Pipeline", color="cyan")
    for ax, (title, img) in zip(axes, steps.items()):
        ax.imshow(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
        ax.set_title(title, color="white", fontsize=10)
        ax.axis("off")
    plt.tight_layout()
    if save_path:
        plt.savefig(save_path, dpi=120, bbox_inches="tight")
        print(f"Saved: {save_path}")
    else:
        plt.show()