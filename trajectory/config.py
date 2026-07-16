"""
config.py
━━━━━━━━━
Physical constants and mission-control thresholds.
All values in SI units unless noted.
"""

# ── Physical Constants ────────────────────────────────
GM          = 3.986004418e14   # Earth gravitational parameter μ = G×M  (m³/s²)
EARTH_RADIUS = 6.371e6         # Earth mean radius (m)
G           = 6.67430e-11      # Universal gravitational constant (m³/kg/s²)
EARTH_MASS  = 5.972e24         # Earth mass (kg)

# ── Simulation Settings ───────────────────────────────
DT          = 10.0             # Integration time step (seconds)
STEPS       = 5400             # Steps to simulate (5400 × 10s = 15 hours ≈ 9 orbits)
SAVE_EVERY  = 6                # Save every Nth step to reduce memory (every 60s)

# ── Collision Risk Thresholds ─────────────────────────
CRITICAL_DIST_M  = 200        # < 200 m   → CRITICAL collision risk
HIGH_DIST_M      = 1_000      # < 1 km    → HIGH risk
MEDIUM_DIST_M    = 5_000      # < 5 km    → MEDIUM risk
LOW_DIST_M       = 25_000     # < 25 km   → LOW risk (monitoring)
# > 25 km → SAFE

# ── LEO Altitude Range ────────────────────────────────
LEO_MIN_ALT_M    = 160_000    # 160 km (atmospheric drag becomes significant below this)
LEO_MAX_ALT_M    = 2_000_000  # 2000 km

# ── LSTM Predictor Settings ───────────────────────────
LSTM_SEQ_LEN    = 20          # Input sequence length (20 time steps)
LSTM_HIDDEN     = 128         # Hidden state size
LSTM_LAYERS     = 2           # Number of stacked LSTM layers
LSTM_EPOCHS     = 100         # Training epochs
LSTM_LR         = 1e-3        # Learning rate
LSTM_BATCH      = 32          # Batch size

# ── Unit conversions ──────────────────────────────────
KM_TO_M  = 1_000.0
M_TO_KM  = 1 / KM_TO_M