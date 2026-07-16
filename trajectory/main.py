"""
main.py
━━━━━━━
Full end-to-end demo of the trajectory prediction and
collision detection system.

What this runs:
  1. Creates 3 space objects (satellite + 2 debris)
  2. Propagates trajectories using RK4 orbital mechanics
  3. Runs collision detection on all pairs
  4. (Optional) Trains LSTM and runs neural prediction
  5. Generates matplotlib visualizations
  6. Prints final collision report

Run:
    python main.py
    python main.py --lstm           # also run LSTM demo
    python main.py --no-show        # save plots, don't display
    python main.py --steps 3600     # simulate 1 hour (360s×10s steps)
"""

import argparse
import sys
import os
import numpy as np

# Ensure project root is in path
sys.path.insert(0, os.path.dirname(__file__))
os.makedirs("outputs", exist_ok=True)

from config import DT, SAVE_EVERY, M_TO_KM
from physics_predictor import (
    SpaceObject,
    OrbitalPropagator,
    create_circular_orbit_object,
    circular_orbit_velocity,
    orbital_period,
)
from collision_detector import CollisionDetector
from visualizer import (
    plot_3d_orbits,
    plot_distance_over_time,
    plot_altitudes,
    plot_dashboard,
)


# ══════════════════════════════════════════════════════
# SCENARIO SETUP
# ══════════════════════════════════════════════════════

def build_scenario() -> list[SpaceObject]:
    """
    Build a realistic LEO conjunction scenario.

    SAT-ALPHA-7:  Active satellite at 550 km, 51.6° inclination (ISS-like)
    DEBRIS-4521:  Large debris at 548 km, slightly different inclination
                  — approaches SAT-ALPHA-7 from behind
    DEBRIS-1199:  Smaller debris at 555 km, crossing orbit
    """
    objects = []

    # ── SAT-ALPHA-7 (active satellite) ────────────────
    sat = create_circular_orbit_object(
        name             = "SAT-ALPHA-7",
        altitude_m       = 550_000,
        inclination_deg  = 51.6,
        raan_deg         = 0.0,
        true_anomaly_deg = 0.0,
    )
    objects.append(sat)

    # ── DEBRIS-4521 (large fragment, near-miss trajectory) ─
    # Placed 170° ahead in a slightly lower orbit,
    # they'll converge as the faster lower object catches up
    deb1 = create_circular_orbit_object(
        name             = "DEBRIS-4521",
        altitude_m       = 547_500,      # 2.5 km lower → slightly faster
        inclination_deg  = 51.8,         # 0.2° different inclination
        raan_deg         = 0.3,          # 0.3° different RAAN
        true_anomaly_deg = 168.0,        # opposite side of orbit
    )
    objects.append(deb1)

    # ── DEBRIS-1199 (crossing debris) ─────────────────
    deb2 = create_circular_orbit_object(
        name             = "DEBRIS-1199",
        altitude_m       = 555_000,
        inclination_deg  = 55.0,         # Different inclination → crossing orbit
        raan_deg         = 90.0,         # Perpendicular plane
        true_anomaly_deg = 45.0,
    )
    objects.append(deb2)

    return objects


# ══════════════════════════════════════════════════════
# MAIN
# ══════════════════════════════════════════════════════

def main(args):
    print("""
╔══════════════════════════════════════════════════════╗
║   🛰️  TRAJECTORY PREDICTION & COLLISION DETECTION    ║
╚══════════════════════════════════════════════════════╝
    """)

    # ── 1. Build scenario ──────────────────────────────
    print("─" * 55)
    print("STEP 1: INITIALISE SPACE OBJECTS")
    print("─" * 55)
    objects = build_scenario()

    for obj in objects:
        T = orbital_period(obj.altitude_m) / 60
        print(f"\n  {obj.name}")
        print(f"    Altitude  : {obj.altitude_km:.2f} km")
        print(f"    Speed     : {obj.speed_kms:.4f} km/s")
        print(f"    Period    : {T:.2f} min")
        print(f"    Position  : {obj.position * M_TO_KM}")

    # ── 2. Propagate trajectories ──────────────────────
    print(f"\n{'─'*55}")
    print("STEP 2: PROPAGATE TRAJECTORIES (RK4 + J2)")
    print(f"{'─'*55}")
    print(f"  Steps     : {args.steps}")
    print(f"  Time step : {DT} s")
    print(f"  Duration  : {args.steps * DT / 3600:.2f} hours\n")

    propagator   = OrbitalPropagator(include_j2=True)
    trajectories = propagator.propagate_many(
        objects,
        steps      = args.steps,
        dt         = DT,
        save_every = SAVE_EVERY,
    )

    # ── 3. Collision detection ─────────────────────────
    print(f"\n{'─'*55}")
    print("STEP 3: COLLISION DETECTION")
    print(f"{'─'*55}")

    detector = CollisionDetector(position_uncertainty_m=300.0)
    report   = detector.analyse(trajectories)
    report.print_report()

    if report.highest_risk:
        print(report.highest_risk.summary())

    # ── 4. LSTM predictor (optional) ──────────────────
    if args.lstm:
        print(f"\n{'─'*55}")
        print("STEP 4: LSTM TRAJECTORY PREDICTOR")
        print(f"{'─'*55}")
        try:
            from lstm_predictor import TrajectoryLSTM, LSTMTrainer
            from config import LSTM_SEQ_LEN

            # Use SAT-ALPHA-7 trajectory as training data
            sat_traj = trajectories["SAT-ALPHA-7"]
            states   = np.hstack([sat_traj.positions, sat_traj.velocities])
            print(f"  Training on {len(states)} states from SAT-ALPHA-7...")

            trainer = LSTMTrainer()
            trainer.train(states, epochs=30, batch=32)

            # Predict next 50 steps
            seed   = states[-LSTM_SEQ_LEN:]
            preds  = trainer.predict_future(seed, n_steps=50)

            print(f"\n  Predicted next 3 positions (km):")
            for i in range(3):
                p = preds[i] * M_TO_KM
                print(f"    t+{i+1:02d}: [{p[0]:.2f}, {p[1]:.2f}, {p[2]:.2f}] km")

        except ImportError as e:
            print(f"  ⚠️  LSTM demo skipped: {e}")
            print("  Install PyTorch: pip install torch")

    # ── 5. Visualise ───────────────────────────────────
    print(f"\n{'─'*55}")
    print("STEP 5: GENERATING VISUALIZATIONS")
    print(f"{'─'*55}")

    try:
        show = not args.no_show

        print("  Generating full dashboard...")
        plot_dashboard(
            trajectories = trajectories,
            report       = report,
            detector     = detector,
            save_path    = "outputs/collision_dashboard.png",
            show         = show,
        )

        print("  Generating 3D orbit plot...")
        plot_3d_orbits(
            trajectories = trajectories,
            report       = report,
            save_path    = "outputs/orbits_3d.png",
            show         = show,
        )

        print("  Generating distance-over-time plot...")
        plot_distance_over_time(
            trajectories = trajectories,
            detector     = detector,
            save_path    = "outputs/distance_over_time.png",
            show         = show,
        )

        print("  Generating altitude plot...")
        plot_altitudes(
            trajectories = trajectories,
            save_path    = "outputs/altitudes.png",
            show         = show,
        )

        print(f"\n  All plots saved to outputs/")

    except Exception as e:
        print(f"  ⚠️  Visualization error: {e}")
        print("  Install matplotlib: pip install matplotlib")

    # ── 6. Final summary ──────────────────────────────
    print(f"""
╔══════════════════════════════════════════════════════╗
║                  FINAL SUMMARY ✅                    ║
╠══════════════════════════════════════════════════════╣
║  Objects tracked  : {len(objects):<34}║
║  Sim duration     : {f"{args.steps * DT / 3600:.2f} hours":<34}║
║  Conjunctions     : {len(report.conjunctions):<34}║
║  Highest risk     : {(report.highest_risk.risk_level.value if report.highest_risk else "SAFE"):<34}║
║  Output folder    : outputs/                         ║
╚══════════════════════════════════════════════════════╝
    """)


def parse_args():
    p = argparse.ArgumentParser(
        description="Trajectory prediction & collision detection demo"
    )
    p.add_argument("--steps",   type=int,  default=5400,
                   help="Integration steps (default 5400 = ~15h)")
    p.add_argument("--lstm",    action="store_true",
                   help="Also run LSTM predictor demo")
    p.add_argument("--no-show", action="store_true", dest="no_show",
                   help="Save plots without displaying them")
    return p.parse_args()


if __name__ == "__main__":
    main(parse_args())