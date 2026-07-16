"""
lstm_predictor.py
━━━━━━━━━━━━━━━━━
LSTM-based trajectory predictor using PyTorch.

Why LSTM for trajectories?
──────────────────────────
Physics equations are perfect for simple 2-body problems, but
real orbits have perturbations from:
  • Atmospheric drag (changes daily with solar activity)
  • Solar radiation pressure
  • Third-body effects (Moon, Sun gravity)
  • Thruster firings (manoeuvring satellites)

An LSTM learns these patterns from historical telemetry data
and can predict better than pure physics in complex real scenarios.

ARCHITECTURE
────────────
Input sequence (seq_len × 6):
  Each timestep: [x, y, z, vx, vy, vz]  (normalised)
        │
        ▼
  ┌─────────────┐
  │  LSTM Layer │  hidden_size=128, num_layers=2, dropout=0.2
  │  (captures  │
  │  temporal   │
  │  patterns)  │
  └──────┬──────┘
         │  Last hidden state (128,)
         ▼
  ┌─────────────┐
  │  Linear     │  128 → 64 → 3
  │  Layers     │  Predicts [x, y, z] delta at next step
  └──────┬──────┘
         │
         ▼
  Predicted position Δ[x, y, z]

Loss function: MSE (mean squared error on normalised coordinates)
"""

import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
from dataclasses import dataclass
from typing import Optional

from config import (
    LSTM_SEQ_LEN, LSTM_HIDDEN, LSTM_LAYERS,
    LSTM_EPOCHS, LSTM_LR, LSTM_BATCH,
)


# ══════════════════════════════════════════════════════
# MODEL DEFINITION
# ══════════════════════════════════════════════════════

class TrajectoryLSTM(nn.Module):
    """
    LSTM model that predicts the next position given a sequence
    of past [position, velocity] state vectors.

    Input  shape: (batch, seq_len, 6)   ← [x,y,z,vx,vy,vz] per step
    Output shape: (batch, 3)            ← predicted [x,y,z] at t+1
    """

    def __init__(
        self,
        input_size:  int = 6,          # x,y,z,vx,vy,vz
        hidden_size: int = LSTM_HIDDEN,
        num_layers:  int = LSTM_LAYERS,
        output_size: int = 3,          # x,y,z (velocity inferred later)
        dropout:     float = 0.2,
    ):
        super().__init__()
        self.hidden_size = hidden_size
        self.num_layers  = num_layers

        # ── LSTM core ─────────────────────────────────
        # batch_first=True → input shape is (batch, seq, features)
        self.lstm = nn.LSTM(
            input_size   = input_size,
            hidden_size  = hidden_size,
            num_layers   = num_layers,
            batch_first  = True,
            dropout      = dropout if num_layers > 1 else 0.0,
        )

        # ── Fully-connected decoder ────────────────────
        self.decoder = nn.Sequential(
            nn.Linear(hidden_size, 64),
            nn.ReLU(),
            nn.Dropout(0.1),
            nn.Linear(64, output_size),
        )

    def forward(self, x: torch.Tensor,
                hidden: Optional[tuple] = None) -> tuple:
        """
        Forward pass.

        Args:
            x:      (batch, seq_len, 6) input sequence
            hidden: Optional (h_0, c_0) hidden state tuple

        Returns:
            (predictions, hidden_state)
            predictions: (batch, 3) — next [x, y, z]
        """
        # lstm_out: (batch, seq_len, hidden_size)
        lstm_out, hidden = self.lstm(x, hidden)

        # Take only the last time step's output
        last_out = lstm_out[:, -1, :]       # (batch, hidden_size)

        predictions = self.decoder(last_out)  # (batch, 3)
        return predictions, hidden

    def predict_sequence(self, seed_seq: torch.Tensor,
                         n_steps: int) -> torch.Tensor:
        """
        Auto-regressively predict n_steps into the future.

        Args:
            seed_seq: (1, seq_len, 6) initial sequence
            n_steps:  number of future steps to predict

        Returns:
            (n_steps, 3) predicted positions
        """
        self.eval()
        predictions = []
        current_seq = seed_seq.clone()

        with torch.no_grad():
            hidden = None
            for _ in range(n_steps):
                pred, hidden = self.forward(current_seq, hidden)
                predictions.append(pred.squeeze(0))  # (3,)

                # Roll the window: drop oldest, append new prediction
                # Fill velocity with zeros as approximation (position-only output)
                new_step = torch.zeros(1, 1, 6, device=seed_seq.device)
                new_step[0, 0, :3] = pred[0]
                # Estimate velocity as position difference
                new_step[0, 0, 3:] = pred[0] - current_seq[0, -1, :3]
                current_seq = torch.cat([current_seq[:, 1:, :], new_step], dim=1)

        return torch.stack(predictions)     # (n_steps, 3)


# ══════════════════════════════════════════════════════
# DATASET
# ══════════════════════════════════════════════════════

class TrajectoryDataset(Dataset):
    """
    Sliding-window dataset from trajectory data.

    For each valid window of length seq_len, the target is
    the position at the very next timestep.

    Example (seq_len=5):
      Input:  steps [0,1,2,3,4]  → Target: position at step 5
      Input:  steps [1,2,3,4,5]  → Target: position at step 6
      ...
    """

    def __init__(self, states: np.ndarray, seq_len: int = LSTM_SEQ_LEN,
                 mean: np.ndarray = None, std: np.ndarray = None):
        """
        Args:
            states: (N, 6) array of [x,y,z,vx,vy,vz] state vectors
            seq_len: sliding window length
        """
        self.seq_len = seq_len

        # ── Normalise ──────────────────────────────────
        if mean is None:
            self.mean = states.mean(axis=0)
            self.std  = states.std(axis=0) + 1e-8   # Avoid division by zero
        else:
            self.mean = mean
            self.std  = std

        norm_states = (states - self.mean) / self.std

        # ── Create sliding windows ─────────────────────
        self.X = []   # Input sequences
        self.y = []   # Target positions

        for i in range(len(norm_states) - seq_len):
            self.X.append(norm_states[i : i + seq_len])       # (seq_len, 6)
            self.y.append(norm_states[i + seq_len, :3])       # (3,) position only

        self.X = np.array(self.X, dtype=np.float32)
        self.y = np.array(self.y, dtype=np.float32)

    def __len__(self):
        return len(self.X)

    def __getitem__(self, idx):
        return torch.tensor(self.X[idx]), torch.tensor(self.y[idx])


# ══════════════════════════════════════════════════════
# TRAINER
# ══════════════════════════════════════════════════════

class LSTMTrainer:
    """Trains the LSTM on one or more trajectory datasets."""

    def __init__(self, model: TrajectoryLSTM = None,
                 device: str = None):
        self.device = device or ("mps" if torch.backends.mps.is_available()
                                 else "cuda" if torch.cuda.is_available()
                                 else "cpu")
        self.model  = model or TrajectoryLSTM()
        self.model.to(self.device)
        print(f"Device: {self.device}")

    def train(self, states: np.ndarray,
              epochs:    int   = LSTM_EPOCHS,
              lr:        float = LSTM_LR,
              batch:     int   = LSTM_BATCH,
              val_split: float = 0.1) -> dict:
        """
        Train the model on trajectory data.

        Args:
            states:    (N, 6) array of historical state vectors
            epochs:    training epochs
            lr:        learning rate
            batch:     mini-batch size
            val_split: fraction of data to hold out for validation

        Returns:
            dict with train/val loss history
        """
        # ── Build dataset ──────────────────────────────
        dataset = TrajectoryDataset(states, seq_len=LSTM_SEQ_LEN)
        self.normaliser_mean = dataset.mean
        self.normaliser_std  = dataset.std

        n_val   = int(len(dataset) * val_split)
        n_train = len(dataset) - n_val
        train_ds, val_ds = torch.utils.data.random_split(
            dataset, [n_train, n_val],
            generator=torch.Generator().manual_seed(42)
        )

        train_loader = DataLoader(train_ds, batch_size=batch, shuffle=True)
        val_loader   = DataLoader(val_ds,   batch_size=batch, shuffle=False)

        # ── Optimiser and loss ─────────────────────────
        optimiser = torch.optim.Adam(self.model.parameters(), lr=lr)
        scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(
            optimiser, T_max=epochs, eta_min=lr * 0.01
        )
        criterion = nn.MSELoss()

        history = {"train_loss": [], "val_loss": []}

        print(f"\nTraining LSTM: {n_train} train / {n_val} val samples")
        print(f"{'Epoch':>6} {'Train Loss':>12} {'Val Loss':>10} {'LR':>10}")
        print("─" * 45)

        best_val_loss = float("inf")

        for epoch in range(1, epochs + 1):
            # ── Training ──────────────────────────────
            self.model.train()
            train_loss = 0.0
            for X_batch, y_batch in train_loader:
                X_batch = X_batch.to(self.device)
                y_batch = y_batch.to(self.device)

                optimiser.zero_grad()
                predictions, _ = self.model(X_batch)
                loss = criterion(predictions, y_batch)
                loss.backward()

                # Gradient clipping prevents exploding gradients
                torch.nn.utils.clip_grad_norm_(self.model.parameters(), 1.0)
                optimiser.step()
                train_loss += loss.item()

            # ── Validation ────────────────────────────
            self.model.eval()
            val_loss = 0.0
            with torch.no_grad():
                for X_batch, y_batch in val_loader:
                    X_batch = X_batch.to(self.device)
                    y_batch = y_batch.to(self.device)
                    predictions, _ = self.model(X_batch)
                    val_loss += criterion(predictions, y_batch).item()

            train_loss /= len(train_loader)
            val_loss   /= len(val_loader) if len(val_loader) > 0 else 1
            current_lr = scheduler.get_last_lr()[0]

            history["train_loss"].append(train_loss)
            history["val_loss"].append(val_loss)
            scheduler.step()

            if epoch % 10 == 0 or epoch == 1:
                print(f"{epoch:>6}   {train_loss:>12.6f}   {val_loss:>10.6f}   {current_lr:.6f}")

            # Save best model
            if val_loss < best_val_loss:
                best_val_loss = val_loss
                torch.save(self.model.state_dict(), "outputs/lstm_best.pt")

        print(f"\n✅ Training complete | Best val loss: {best_val_loss:.6f}")
        print(f"   Saved: outputs/lstm_best.pt")
        return history

    def predict_future(self, recent_states: np.ndarray,
                       n_steps: int = 100) -> np.ndarray:
        """
        Predict future positions from recent history.

        Args:
            recent_states: (seq_len, 6) array of recent states (raw, not normalised)
            n_steps:       how many future steps to predict

        Returns:
            (n_steps, 3) predicted positions in metres
        """
        # Normalise
        norm = (recent_states - self.normaliser_mean) / self.normaliser_std
        X    = torch.tensor(norm[np.newaxis], dtype=torch.float32).to(self.device)

        # Predict
        preds_norm = self.model.predict_sequence(X, n_steps)

        # De-normalise (only position channels 0:3)
        preds_norm = preds_norm.cpu().numpy()
        preds = (preds_norm * self.normaliser_std[:3]) + self.normaliser_mean[:3]
        return preds


# ══════════════════════════════════════════════════════
# QUICK DEMO
# ══════════════════════════════════════════════════════

if __name__ == "__main__":
    import sys
    sys.path.insert(0, ".")
    from physics_predictor import create_circular_orbit_object, OrbitalPropagator

    print("=" * 55)
    print("  LSTM TRAJECTORY PREDICTOR — Demo")
    print("=" * 55)

    # Generate training data using physics propagator
    print("\n1. Generating training data (physics simulation)...")
    sat = create_circular_orbit_object("SAT-ALPHA-7", altitude_m=550_000,
                                       inclination_deg=51.6)
    prop   = OrbitalPropagator(include_j2=True)
    result = prop.propagate(sat, steps=3000, dt=10, save_every=1)

    # Build state array: [x, y, z, vx, vy, vz]
    states = np.hstack([result.positions, result.velocities])  # (N, 6)
    print(f"   State shape: {states.shape}")

    # Train LSTM
    print("\n2. Training LSTM...")
    import os; os.makedirs("outputs", exist_ok=True)
    model   = TrajectoryLSTM()
    trainer = LSTMTrainer(model)
    history = trainer.train(states, epochs=30, batch=32)

    # Predict future trajectory
    print("\n3. Predicting future 50 steps...")
    seed = states[-LSTM_SEQ_LEN:]                     # last seq_len steps
    preds = trainer.predict_future(seed, n_steps=50)  # (50, 3)

    print(f"\nPredicted positions (first 3 steps):")
    for i in range(3):
        p = preds[i] / 1e6
        print(f"  t+{i+1:02d}: [{p[0]:.4f}, {p[1]:.4f}, {p[2]:.4f}] × 10⁶ m")

    # Compare prediction vs actual (if available)
    if len(result.positions) > LSTM_SEQ_LEN + 5:
        actual = result.positions[-(50):][:3]
        errors_km = np.linalg.norm(preds[:3] - actual, axis=1) / 1000
        print(f"\nPrediction error vs physics:")
        for i, e in enumerate(errors_km):
            print(f"  t+{i+1}: {e:.3f} km")

    print("\n✅ LSTM predictor OK")