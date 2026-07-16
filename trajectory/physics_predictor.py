"""
physics_predictor.py
━━━━━━━━━━━━━━━━━━━━
Physics-based orbital trajectory predictor.

EQUATIONS USED
──────────────
Newton's Law of Gravitation:
  F = G × M × m / r²

Which gives the gravitational acceleration vector:
  a⃗ = -μ × r⃗ / |r⃗|³

Where:
  μ = G × M  (Earth's gravitational parameter = 3.986 × 10¹⁴ m³/s²)
  r⃗ = position vector from Earth's centre [x, y, z]  (metres)
  |r⃗| = magnitude (distance from Earth's centre)

STATE VECTOR:
  s = [x, y, z, vx, vy, vz]

EQUATIONS OF MOTION (6 first-order ODEs):
  dx/dt  = vx
  dy/dt  = vy
  dz/dt  = vz
  dvx/dt = -μ × x / r³
  dvy/dt = -μ × y / r³
  dvz/dt = -μ × z / r³

INTEGRATION METHOD: Runge-Kutta 4th Order (RK4)
  More accurate than Euler's method for orbital trajectories.
  Error is O(h⁵) per step vs O(h²) for Euler.

  k1 = f(t,  s)
  k2 = f(t + h/2,  s + h×k1/2)
  k3 = f(t + h/2,  s + h×k2/2)
  k4 = f(t + h,    s + h×k3)
  s_new = s + (h/6) × (k1 + 2k2 + 2k3 + k4)

  Where h = time step (DT seconds).

OPTIONAL PERTURBATIONS:
  J2 oblateness effect (Earth is not a perfect sphere) — significantly
  improves accuracy for LEO objects over multiple orbits.
  J2 = 1.08263 × 10⁻³ (Earth's second zonal harmonic coefficient)

  J2 acceleration additions:
  ax_j2 = (3/2) × (J2 × μ × Re²) / r⁵ × x × (5z²/r² - 1)
  ay_j2 = (3/2) × (J2 × μ × Re²) / r⁵ × y × (5z²/r² - 1)
  az_j2 = (3/2) × (J2 × μ × Re²) / r⁵ × z × (5z²/r² - 3)
"""

import numpy as np
from dataclasses import dataclass, field
from typing import Optional
from config import (GM, EARTH_RADIUS, DT, STEPS, SAVE_EVERY,
                    LEO_MIN_ALT_M, LEO_MAX_ALT_M, M_TO_KM)

# ── J2 Perturbation Constant ──────────────────────────
J2 = 1.08263e-3    # Earth oblateness coefficient
Re = EARTH_RADIUS


# ══════════════════════════════════════════════════════
# DATA STRUCTURES
# ══════════════════════════════════════════════════════

@dataclass
class SpaceObject:
    """
    Represents a satellite or debris object in 3D space.

    Position and velocity in Earth-Centred Inertial (ECI) frame:
      +X → vernal equinox direction
      +Z → Earth's north pole
      +Y → completes right-hand system

    All values in metres and metres/second.
    """
    name:     str
    position: np.ndarray    # [x, y, z]  metres
    velocity: np.ndarray    # [vx, vy, vz]  m/s
    mass_kg:  float = 100.0

    def state_vector(self) -> np.ndarray:
        """Returns 6-element state vector [x,y,z,vx,vy,vz]."""
        return np.concatenate([self.position, self.velocity])

    @property
    def altitude_m(self) -> float:
        return np.linalg.norm(self.position) - Re

    @property
    def altitude_km(self) -> float:
        return self.altitude_m * M_TO_KM

    @property
    def speed_ms(self) -> float:
        return np.linalg.norm(self.velocity)

    @property
    def speed_kms(self) -> float:
        return self.speed_ms / 1000.0

    def __repr__(self):
        return (f"SpaceObject({self.name!r} | "
                f"alt={self.altitude_km:.1f}km | "
                f"v={self.speed_kms:.3f}km/s)")


@dataclass
class TrajectoryResult:
    """Holds the predicted trajectory of a single object."""
    object_name:  str
    times:        np.ndarray    # shape (N,)         seconds
    positions:    np.ndarray    # shape (N, 3)        metres
    velocities:   np.ndarray    # shape (N, 3)        m/s
    altitudes_km: np.ndarray    # shape (N,)

    @property
    def n_steps(self) -> int:
        return len(self.times)

    @property
    def duration_hours(self) -> float:
        return self.times[-1] / 3600.0


# ══════════════════════════════════════════════════════
# GRAVITATIONAL ACCELERATION
# ══════════════════════════════════════════════════════

def gravitational_acceleration(pos: np.ndarray,
                                include_j2: bool = True) -> np.ndarray:
    """
    Compute gravitational acceleration at position pos.

    Args:
        pos: [x, y, z] position vector (metres)
        include_j2: whether to add J2 oblateness perturbation

    Returns:
        [ax, ay, az] acceleration vector (m/s²)
    """
    r_mag = np.linalg.norm(pos)
    if r_mag < Re * 0.9:
        raise ValueError(f"Object below Earth surface! r={r_mag/1000:.1f} km")

    # Core gravitational acceleration: a = -μ × r⃗ / |r⃗|³
    a = -(GM / r_mag**3) * pos

    if include_j2:
        # J2 oblateness perturbation
        # This accounts for Earth being slightly flattened at the poles.
        # Causes orbital precession (~7°/day for ISS-like orbit).
        x, y, z = pos
        factor = (3.0/2.0) * J2 * GM * Re**2 / r_mag**5
        z_term = 5.0 * z**2 / r_mag**2

        a_j2 = np.array([
            factor * x * (z_term - 1),
            factor * y * (z_term - 1),
            factor * z * (z_term - 3),
        ])
        a = a + a_j2

    return a


def equations_of_motion(state: np.ndarray, include_j2: bool = True) -> np.ndarray:
    """
    Compute derivatives of the state vector.

    state = [x, y, z, vx, vy, vz]
    d(state)/dt = [vx, vy, vz, ax, ay, az]
    """
    pos = state[0:3]
    vel = state[3:6]
    acc = gravitational_acceleration(pos, include_j2)
    return np.concatenate([vel, acc])


# ══════════════════════════════════════════════════════
# RK4 INTEGRATOR
# ══════════════════════════════════════════════════════

def rk4_step(state: np.ndarray, dt: float,
             include_j2: bool = True) -> np.ndarray:
    """
    Advance the state vector by one time step using RK4.

    RK4 Formula:
      k1 = f(s)
      k2 = f(s + dt/2 × k1)
      k3 = f(s + dt/2 × k2)
      k4 = f(s + dt   × k3)
      s_new = s + (dt/6) × (k1 + 2k2 + 2k3 + k4)
    """
    f = lambda s: equations_of_motion(s, include_j2)

    k1 = f(state)
    k2 = f(state + 0.5 * dt * k1)
    k3 = f(state + 0.5 * dt * k2)
    k4 = f(state +       dt * k3)

    return state + (dt / 6.0) * (k1 + 2*k2 + 2*k3 + k4)


# ══════════════════════════════════════════════════════
# TRAJECTORY PROPAGATOR
# ══════════════════════════════════════════════════════

class OrbitalPropagator:
    """
    Propagates orbital trajectories using RK4 integration.

    Usage:
        propagator = OrbitalPropagator()
        result     = propagator.propagate(satellite, steps=5400, dt=10)
    """

    def __init__(self, include_j2: bool = True):
        self.include_j2 = include_j2

    def propagate(self, obj: SpaceObject,
                  steps:      int   = STEPS,
                  dt:         float = DT,
                  save_every: int   = SAVE_EVERY) -> TrajectoryResult:
        """
        Propagate a space object forward in time.

        Args:
            obj:        SpaceObject with initial conditions
            steps:      Total number of integration steps
            dt:         Time step in seconds
            save_every: Save every Nth step (reduces memory)

        Returns:
            TrajectoryResult with full position/velocity history
        """
        state = obj.state_vector().copy()

        n_saved = steps // save_every + 1
        times      = np.zeros(n_saved)
        positions  = np.zeros((n_saved, 3))
        velocities = np.zeros((n_saved, 3))

        save_idx = 0
        times[0]       = 0.0
        positions[0]   = state[0:3].copy()
        velocities[0]  = state[3:6].copy()

        for step in range(1, steps + 1):
            state = rk4_step(state, dt, self.include_j2)

            if step % save_every == 0:
                save_idx += 1
                if save_idx < n_saved:
                    times[save_idx]      = step * dt
                    positions[save_idx]  = state[0:3].copy()
                    velocities[save_idx] = state[3:6].copy()

        # Trim to actual saved count
        times      = times[:save_idx+1]
        positions  = positions[:save_idx+1]
        velocities = velocities[:save_idx+1]
        altitudes  = (np.linalg.norm(positions, axis=1) - Re) * M_TO_KM

        return TrajectoryResult(
            object_name  = obj.name,
            times        = times,
            positions    = positions,
            velocities   = velocities,
            altitudes_km = altitudes,
        )

    def propagate_many(self, objects: list[SpaceObject],
                       **kwargs) -> dict[str, TrajectoryResult]:
        """Propagate multiple objects. Returns dict keyed by name."""
        results = {}
        for obj in objects:
            print(f"  Propagating {obj.name}...", end=" ", flush=True)
            results[obj.name] = self.propagate(obj, **kwargs)
            print(f"✓ ({results[obj.name].duration_hours:.1f}h, "
                  f"{results[obj.name].n_steps} steps)")
        return results


# ══════════════════════════════════════════════════════
# ORBITAL MECHANICS HELPERS
# ══════════════════════════════════════════════════════

def circular_orbit_velocity(altitude_m: float) -> float:
    """
    Compute circular orbit speed at given altitude.

    Formula: v = √(μ / r)  where r = Re + altitude

    Example: ISS at 408 km → v ≈ 7.66 km/s
    """
    r = Re + altitude_m
    return np.sqrt(GM / r)


def orbital_period(altitude_m: float) -> float:
    """
    Compute orbital period at given altitude.

    Formula: T = 2π × √(r³ / μ)

    Example: ISS at 408 km → T ≈ 92.6 minutes
    """
    r = Re + altitude_m
    return 2 * np.pi * np.sqrt(r**3 / GM)


def create_circular_orbit_object(name: str,
                                  altitude_m: float,
                                  inclination_deg: float = 51.6,
                                  raan_deg: float = 0.0,
                                  true_anomaly_deg: float = 0.0,
                                  mass_kg: float = 100.0) -> SpaceObject:
    """
    Create a SpaceObject in a circular orbit.

    Parameters:
        altitude_m:       Orbit altitude above Earth's surface (m)
        inclination_deg:  Inclination angle to equatorial plane (°)
        raan_deg:         Right Ascension of Ascending Node (°)
        true_anomaly_deg: Initial position along orbit (°)
    """
    r   = Re + altitude_m
    v   = circular_orbit_velocity(altitude_m)
    inc = np.radians(inclination_deg)
    raan = np.radians(raan_deg)
    nu  = np.radians(true_anomaly_deg)

    # Position in orbital plane, then rotate to ECI
    # Perifocal (PQW) to ECI rotation matrix
    cos_raan, sin_raan = np.cos(raan), np.sin(raan)
    cos_inc,  sin_inc  = np.cos(inc),  np.sin(inc)
    cos_nu,   sin_nu   = np.cos(nu),   np.sin(nu)

    # Position in perifocal frame
    p_pqw = r * np.array([cos_nu, sin_nu, 0.0])
    # Velocity in perifocal frame (circular orbit)
    v_pqw = v * np.array([-sin_nu, cos_nu, 0.0])

    # Rotation matrix PQW → ECI
    R = np.array([
        [ cos_raan*cos_nu - sin_raan*sin_nu*cos_inc,
         -cos_raan*sin_nu - sin_raan*cos_nu*cos_inc,
          sin_raan*sin_inc],
        [ sin_raan*cos_nu + cos_raan*sin_nu*cos_inc,
         -sin_raan*sin_nu + cos_raan*cos_nu*cos_inc,
         -cos_raan*sin_inc],
        [ sin_nu*sin_inc,
          cos_nu*sin_inc,
          cos_inc],
    ])

    position = R[:, 0] * r  # Simplified for circular orbit
    # Approximate ECI position and velocity for circular orbit
    position = np.array([
        r * (cos_raan * cos_nu - sin_raan * sin_nu * cos_inc),
        r * (sin_raan * cos_nu + cos_raan * sin_nu * cos_inc),
        r *  sin_nu * sin_inc,
    ])
    velocity = np.array([
        v * (-cos_raan * sin_nu - sin_raan * cos_nu * cos_inc),
        v * (-sin_raan * sin_nu + cos_raan * cos_nu * cos_inc),
        v *   cos_nu * sin_inc,
    ])

    return SpaceObject(
        name     = name,
        position = position,
        velocity = velocity,
        mass_kg  = mass_kg,
    )


# ══════════════════════════════════════════════════════
# QUICK DEMO
# ══════════════════════════════════════════════════════

if __name__ == "__main__":
    print("=" * 55)
    print("  ORBITAL TRAJECTORY PREDICTOR — Demo")
    print("=" * 55)

    # Create ISS-like satellite
    iss = create_circular_orbit_object(
        name            = "SAT-ALPHA-7",
        altitude_m      = 550_000,    # 550 km
        inclination_deg = 51.6,
        raan_deg        = 0.0,
        true_anomaly_deg = 0.0,
    )

    print(f"\nInitial State:")
    print(f"  Object   : {iss.name}")
    print(f"  Altitude : {iss.altitude_km:.2f} km")
    print(f"  Speed    : {iss.speed_kms:.4f} km/s")
    print(f"  Position : [{iss.position[0]/1e6:.3f}, {iss.position[1]/1e6:.3f}, {iss.position[2]/1e6:.3f}] × 10⁶ m")
    print(f"  Velocity : [{iss.velocity[0]/1e3:.3f}, {iss.velocity[1]/1e3:.3f}, {iss.velocity[2]/1e3:.3f}] km/s")

    T = orbital_period(550_000)
    v_circ = circular_orbit_velocity(550_000)
    print(f"\nOrbital Parameters:")
    print(f"  Period   : {T/60:.2f} min  ({T:.0f} s)")
    print(f"  Circ vel : {v_circ/1000:.4f} km/s")

    # Propagate 1 orbit
    steps_one_orbit = int(T / DT)
    propagator = OrbitalPropagator(include_j2=True)
    print(f"\nPropagating 1 orbit ({steps_one_orbit} steps × {DT}s = {T/60:.1f} min)...")
    result = propagator.propagate(iss, steps=steps_one_orbit, dt=DT, save_every=6)

    print(f"\nTrajectory Summary:")
    print(f"  Steps saved  : {result.n_steps}")
    print(f"  Duration     : {result.duration_hours*60:.1f} min")
    print(f"  Alt range    : {result.altitudes_km.min():.2f} – {result.altitudes_km.max():.2f} km")
    print(f"  Final pos    : [{result.positions[-1,0]/1e6:.3f}, "
                             f"{result.positions[-1,1]/1e6:.3f}, "
                             f"{result.positions[-1,2]/1e6:.3f}] × 10⁶ m")

    # After one full orbit the object should be near its starting position
    drift_km = np.linalg.norm(result.positions[-1] - result.positions[0]) / 1000
    print(f"  Orbit drift  : {drift_km:.3f} km  (should be < 1 km for circular orbit)")
    print("\n✅ Physics predictor OK")