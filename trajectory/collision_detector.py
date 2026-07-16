"""
collision_detector.py
━━━━━━━━━━━━━━━━━━━━━
Collision detection and risk assessment between space objects.

COLLISION DETECTION APPROACH
──────────────────────────────
For two objects with trajectories A(t) and B(t):

1. MINIMUM DISTANCE SCAN
   Compute d(t) = ||A(t) - B(t)||  at every timestep.
   Find the global minimum → this is the Closest Point of Approach (CPA).

2. TIME OF CLOSEST APPROACH (TCA)
   The time t* where d(t) is minimised.

3. MISS DISTANCE
   The 3D Euclidean distance at TCA:
     miss = ||A(t*) - B(t*)||

4. COLLISION PROBABILITY (simplified)
   A simplified Gaussian model:
     P_c ≈ exp(−d²_miss / (2 × σ²_combined))

   Where σ_combined = √(σ_A² + σ_B²)
   σ = combined position uncertainty (typically 100–1000m for LEO objects)

5. RISK CLASSIFICATION
   Based on miss distance and probability:
   ┌──────────────┬───────────┬──────────────────────────────┐
   │ Level        │ Distance  │ Action                       │
   ├──────────────┼───────────┼──────────────────────────────┤
   │ CRITICAL     │ < 200 m   │ Emergency manoeuvre required │
   │ HIGH         │ < 1 km    │ Collision avoidance manoeuvre │
   │ MEDIUM       │ < 5 km    │ Increased monitoring         │
   │ LOW          │ < 25 km   │ Log and watch                │
   │ SAFE         │ > 25 km   │ No action needed             │
   └──────────────┴───────────┴──────────────────────────────┘
"""

import numpy as np
from dataclasses import dataclass, field
from typing import Optional
from enum import Enum

from config import (
    CRITICAL_DIST_M, HIGH_DIST_M, MEDIUM_DIST_M, LOW_DIST_M, M_TO_KM
)
from physics_predictor import TrajectoryResult


# ══════════════════════════════════════════════════════
# RISK LEVEL ENUM
# ══════════════════════════════════════════════════════

class RiskLevel(str, Enum):
    SAFE     = "SAFE"
    LOW      = "LOW"
    MEDIUM   = "MEDIUM"
    HIGH     = "HIGH"
    CRITICAL = "CRITICAL"

RISK_COLORS = {
    RiskLevel.SAFE:     "#00e676",   # green
    RiskLevel.LOW:      "#ffd600",   # yellow
    RiskLevel.MEDIUM:   "#ff6d00",   # orange
    RiskLevel.HIGH:     "#ff1744",   # red
    RiskLevel.CRITICAL: "#d500f9",   # purple
}


# ══════════════════════════════════════════════════════
# RESULT DATA CLASSES
# ══════════════════════════════════════════════════════

@dataclass
class ConjunctionEvent:
    """
    Describes a single close-approach event between two objects.

    TCA = Time of Closest Approach
    CPA = Closest Point of Approach
    """
    object_a:          str
    object_b:          str
    tca_seconds:       float          # Time of closest approach (s from epoch)
    miss_distance_m:   float          # Distance at TCA (metres)
    relative_speed_ms: float          # Relative speed at TCA (m/s)
    collision_prob:    float          # Estimated collision probability (0–1)
    risk_level:        RiskLevel
    position_a_tca:    np.ndarray     # Position of A at TCA
    position_b_tca:    np.ndarray     # Position of B at TCA

    @property
    def miss_distance_km(self) -> float:
        return self.miss_distance_m * M_TO_KM

    @property
    def tca_minutes(self) -> float:
        return self.tca_seconds / 60.0

    @property
    def tca_hours(self) -> float:
        return self.tca_seconds / 3600.0

    def summary(self) -> str:
        return (
            f"\n{'═'*55}\n"
            f"  CONJUNCTION EVENT\n"
            f"{'─'*55}\n"
            f"  Objects          : {self.object_a}  ↔  {self.object_b}\n"
            f"  Risk Level       : {self.risk_level.value}\n"
            f"  Miss Distance    : {self.miss_distance_km:.4f} km  ({self.miss_distance_m:.1f} m)\n"
            f"  Collision Prob   : {self.collision_prob*100:.4f} %\n"
            f"  TCA              : {self.tca_minutes:.2f} min  ({self.tca_hours:.3f} h)\n"
            f"  Relative Speed   : {self.relative_speed_ms/1000:.3f} km/s\n"
            f"{'═'*55}"
        )


@dataclass
class CollisionReport:
    """Full collision analysis report for a set of objects."""
    conjunctions:   list[ConjunctionEvent]
    objects_checked: list[str]
    simulation_hours: float

    @property
    def n_critical(self) -> int:
        return sum(1 for c in self.conjunctions if c.risk_level == RiskLevel.CRITICAL)

    @property
    def n_high(self) -> int:
        return sum(1 for c in self.conjunctions if c.risk_level == RiskLevel.HIGH)

    @property
    def highest_risk(self) -> Optional[ConjunctionEvent]:
        if not self.conjunctions:
            return None
        return min(self.conjunctions, key=lambda c: c.miss_distance_m)

    def print_report(self):
        print(f"\n{'═'*55}")
        print(f"  COLLISION ANALYSIS REPORT")
        print(f"{'═'*55}")
        print(f"  Objects checked  : {', '.join(self.objects_checked)}")
        print(f"  Sim duration     : {self.simulation_hours:.1f} hours")
        print(f"  Conjunctions     : {len(self.conjunctions)} total")
        print(f"  Critical         : {self.n_critical}")
        print(f"  High risk        : {self.n_high}")
        print(f"{'─'*55}")

        if not self.conjunctions:
            print(f"  ✅ No conjunction events detected.")
        else:
            for c in sorted(self.conjunctions, key=lambda x: x.miss_distance_m):
                risk_icon = {"CRITICAL":"🚨","HIGH":"🔴","MEDIUM":"🟡",
                             "LOW":"🟢","SAFE":"✅"}[c.risk_level.value]
                print(f"\n  {risk_icon} {c.risk_level.value}  |  "
                      f"{c.object_a} ↔ {c.object_b}")
                print(f"     Miss: {c.miss_distance_km:.3f} km   "
                      f"TCA: {c.tca_minutes:.1f} min   "
                      f"P_c: {c.collision_prob*100:.3f}%")
        print(f"{'═'*55}")


# ══════════════════════════════════════════════════════
# COLLISION DETECTOR
# ══════════════════════════════════════════════════════

class CollisionDetector:
    """
    Analyses predicted trajectories for close-approach events.

    Usage:
        detector = CollisionDetector()
        report   = detector.analyse(trajectories_dict)
    """

    def __init__(
        self,
        position_uncertainty_m: float = 500.0,   # Combined 1-σ position error
    ):
        """
        Args:
            position_uncertainty_m: Combined 1-σ position uncertainty.
                Used in collision probability formula.
                Typical values:
                  TLE-based tracking  : 100–1000 m
                  Radar tracking      : 50–200 m
                  GPS-equipped sat    : 10–50 m
        """
        self.sigma = position_uncertainty_m

    # ── Distance Calculation ───────────────────────────

    def compute_distance_series(
        self,
        traj_a: TrajectoryResult,
        traj_b: TrajectoryResult,
    ) -> tuple[np.ndarray, np.ndarray]:
        """
        Compute distance between two objects at every shared timestep.

        If trajectories have different time arrays, interpolate B to match A.

        Returns:
            times:     (N,) time array in seconds
            distances: (N,) distance array in metres
        """
        # If same time grid, compute directly
        if np.allclose(traj_a.times, traj_b.times):
            times     = traj_a.times
            dist_vecs = traj_b.positions - traj_a.positions    # (N, 3)
            distances = np.linalg.norm(dist_vecs, axis=1)      # (N,)
            return times, distances

        # Otherwise interpolate B onto A's time grid
        common_start = max(traj_a.times[0],  traj_b.times[0])
        common_end   = min(traj_a.times[-1], traj_b.times[-1])

        mask = (traj_a.times >= common_start) & (traj_a.times <= common_end)
        times = traj_a.times[mask]
        pos_a = traj_a.positions[mask]

        pos_b_interp = np.zeros_like(pos_a)
        for i in range(3):
            pos_b_interp[:, i] = np.interp(times, traj_b.times, traj_b.positions[:, i])

        distances = np.linalg.norm(pos_b_interp - pos_a, axis=1)
        return times, distances

    # ── Closest Approach ──────────────────────────────

    def find_closest_approach(
        self,
        traj_a: TrajectoryResult,
        traj_b: TrajectoryResult,
    ) -> tuple[float, float, int]:
        """
        Find the Time and Distance of Closest Approach (TCA / DCA).

        Algorithm:
          1. Compute distance d(t) at all timesteps
          2. Find global minimum index
          3. Refine with parabolic interpolation near minimum

        Returns:
            tca_seconds:    time of closest approach (s)
            min_distance_m: minimum distance (m)
            min_idx:        index in time array
        """
        times, distances = self.compute_distance_series(traj_a, traj_b)

        min_idx = int(np.argmin(distances))
        min_dist = distances[min_idx]
        tca      = times[min_idx]

        # Parabolic refinement around minimum (sub-step accuracy)
        if 0 < min_idx < len(distances) - 1:
            d_prev = distances[min_idx - 1]
            d_curr = distances[min_idx]
            d_next = distances[min_idx + 1]
            dt     = times[1] - times[0] if len(times) > 1 else 1.0

            # Parabola: d = a×t² + b×t + c, find vertex
            denom = 2 * (d_prev - 2*d_curr + d_next)
            if abs(denom) > 1e-10:
                delta_t = dt * (d_prev - d_next) / denom
                tca     = tca + delta_t
                # Refined distance (linear interpolation)
                alpha   = abs(delta_t) / dt
                min_dist = d_curr * (1 - alpha) + min(d_prev, d_next) * alpha

        return tca, min_dist, min_idx

    # ── Collision Probability ──────────────────────────

    def collision_probability(self, miss_distance_m: float,
                               combined_size_m: float = 10.0) -> float:
        """
        Simplified collision probability using Gaussian miss-distance model.

        Formula:
          P_c = exp(−d²_miss / (2 × σ²_eff))

        Where σ_eff = sqrt(σ² + (size/2)²)
        This captures both positional uncertainty AND physical object size.

        Note: Production systems use the Akella-Alfriend formula for
        accurate 3D probability from full covariance matrices.
        """
        sigma_eff = np.sqrt(self.sigma**2 + (combined_size_m / 2)**2)
        prob      = np.exp(-(miss_distance_m**2) / (2 * sigma_eff**2))
        return float(np.clip(prob, 0.0, 1.0))

    # ── Risk Classification ────────────────────────────

    @staticmethod
    def classify_risk(miss_distance_m: float) -> RiskLevel:
        """
        Map miss distance to a risk level.

        Thresholds based on standard conjunction screening practice:
          CRITICAL : miss < 200 m   → immediate avoidance manoeuvre
          HIGH     : miss < 1 km    → manoeuvre likely required
          MEDIUM   : miss < 5 km    → monitor closely
          LOW      : miss < 25 km   → log and observe
          SAFE     : miss ≥ 25 km   → no action needed
        """
        if   miss_distance_m < CRITICAL_DIST_M: return RiskLevel.CRITICAL
        elif miss_distance_m < HIGH_DIST_M:     return RiskLevel.HIGH
        elif miss_distance_m < MEDIUM_DIST_M:   return RiskLevel.MEDIUM
        elif miss_distance_m < LOW_DIST_M:      return RiskLevel.LOW
        else:                                    return RiskLevel.SAFE

    # ── Relative Velocity ─────────────────────────────

    def relative_velocity_at_tca(
        self,
        traj_a: TrajectoryResult,
        traj_b: TrajectoryResult,
        min_idx: int,
    ) -> float:
        """
        Compute the relative speed (m/s) between two objects at TCA.

        Relative velocity v_rel = v_B - v_A
        |v_rel| is the closing speed — relevant for impact energy estimation.

        Typical LEO values: 0.1 – 15 km/s
        """
        idx_a = min(min_idx, len(traj_a.velocities) - 1)
        idx_b = min(min_idx, len(traj_b.velocities) - 1)
        v_rel = traj_b.velocities[idx_b] - traj_a.velocities[idx_a]
        return float(np.linalg.norm(v_rel))

    # ── Full Analysis ─────────────────────────────────

    def analyse_pair(
        self,
        traj_a: TrajectoryResult,
        traj_b: TrajectoryResult,
    ) -> Optional[ConjunctionEvent]:
        """
        Analyse one pair of objects for conjunction events.

        Returns ConjunctionEvent if a close approach is found,
        None if objects remain > LOW_DIST_M apart throughout.
        """
        times, distances = self.compute_distance_series(traj_a, traj_b)

        # Quick check: if all distances are safe, skip
        if distances.min() >= LOW_DIST_M:
            return None

        tca_sec, miss_m, min_idx = self.find_closest_approach(traj_a, traj_b)
        rel_speed = self.relative_velocity_at_tca(traj_a, traj_b, min_idx)
        prob      = self.collision_probability(miss_m)
        risk      = self.classify_risk(miss_m)

        idx_a = min(min_idx, len(traj_a.positions) - 1)
        idx_b = min(min_idx, len(traj_b.positions) - 1)

        return ConjunctionEvent(
            object_a          = traj_a.object_name,
            object_b          = traj_b.object_name,
            tca_seconds       = tca_sec,
            miss_distance_m   = miss_m,
            relative_speed_ms = rel_speed,
            collision_prob    = prob,
            risk_level        = risk,
            position_a_tca    = traj_a.positions[idx_a].copy(),
            position_b_tca    = traj_b.positions[idx_b].copy(),
        )

    def analyse(
        self,
        trajectories: dict[str, TrajectoryResult],
    ) -> CollisionReport:
        """
        Analyse all pairs of objects for conjunction events.

        Args:
            trajectories: dict mapping name → TrajectoryResult

        Returns:
            CollisionReport with all detected conjunction events
        """
        names       = list(trajectories.keys())
        conjunctions = []

        print(f"\n🔍 Analysing {len(names)} objects ({len(names)*(len(names)-1)//2} pairs)...")

        for i in range(len(names)):
            for j in range(i + 1, len(names)):
                a, b = names[i], names[j]
                event = self.analyse_pair(trajectories[a], trajectories[b])
                if event:
                    print(f"  ⚠️  {a} ↔ {b}: {event.risk_level.value} "
                          f"({event.miss_distance_km:.3f} km @ "
                          f"{event.tca_minutes:.1f} min)")
                    conjunctions.append(event)
                else:
                    print(f"  ✅ {a} ↔ {b}: SAFE")

        sim_hours = max(t.duration_hours for t in trajectories.values())
        return CollisionReport(
            conjunctions      = conjunctions,
            objects_checked   = names,
            simulation_hours  = sim_hours,
        )


# ══════════════════════════════════════════════════════
# QUICK DEMO
# ══════════════════════════════════════════════════════

if __name__ == "__main__":
    import sys
    sys.path.insert(0, ".")
    from physics_predictor import (create_circular_orbit_object,
                                    OrbitalPropagator, SpaceObject)

    print("=" * 55)
    print("  COLLISION DETECTOR — Demo")
    print("=" * 55)

    # Create two objects in similar orbits (slightly different RAAN)
    sat = create_circular_orbit_object("SAT-ALPHA-7",
          altitude_m=550_000, inclination_deg=51.6, raan_deg=0.0)
    debris = create_circular_orbit_object("DEBRIS-4521",
             altitude_m=548_000, inclination_deg=51.8, raan_deg=0.5,
             true_anomaly_deg=175.0)

    print(f"\nObject A: {sat}")
    print(f"Object B: {debris}")

    # Propagate both
    propagator = OrbitalPropagator(include_j2=True)
    print("\nPropagating trajectories...")
    trajectories = propagator.propagate_many(
        [sat, debris], steps=3600, dt=10, save_every=3
    )

    # Detect conjunctions
    detector = CollisionDetector(position_uncertainty_m=300.0)
    report   = detector.analyse(trajectories)
    report.print_report()

    if report.highest_risk:
        print(report.highest_risk.summary())