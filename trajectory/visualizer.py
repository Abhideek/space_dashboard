"""
visualizer.py
━━━━━━━━━━━━━
Matplotlib-based visualizations for orbital trajectories and
collision analysis.

Generates:
  1. 3D orbit plot (Earth + trajectories)
  2. Distance over time graph (with risk bands)
  3. Altitude over time graph
  4. Collision probability indicator
  5. Combined dashboard (2×2 grid)
"""

import numpy as np
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from mpl_toolkits.mplot3d import Axes3D
from matplotlib.colors import LinearSegmentedColormap

from config import EARTH_RADIUS, M_TO_KM
from physics_predictor import TrajectoryResult
from collision_detector import CollisionReport, RiskLevel, RISK_COLORS

# ── Style ──────────────────────────────────────────────
SPACE_BG    = "#020b18"
PANEL_BG    = "#071828"
CYAN        = "#00e5ff"
GRID_COLOR  = "#0a2030"
TEXT_COLOR  = "#c8e6f5"

OBJECT_COLORS = [
    "#00e5ff",  # cyan
    "#ff1744",  # red
    "#00e676",  # green
    "#7c4dff",  # purple
    "#ffd600",  # yellow
    "#ff6d00",  # orange
]

plt.rcParams.update({
    "figure.facecolor":  SPACE_BG,
    "axes.facecolor":    PANEL_BG,
    "axes.edgecolor":    GRID_COLOR,
    "axes.labelcolor":   TEXT_COLOR,
    "xtick.color":       TEXT_COLOR,
    "ytick.color":       TEXT_COLOR,
    "text.color":        TEXT_COLOR,
    "grid.color":        GRID_COLOR,
    "grid.linestyle":    "--",
    "grid.linewidth":    0.5,
    "font.family":       "monospace",
})


# ══════════════════════════════════════════════════════
# 1. 3D ORBIT PLOT
# ══════════════════════════════════════════════════════

def plot_3d_orbits(trajectories: dict[str, TrajectoryResult],
                   report: CollisionReport = None,
                   save_path: str = None,
                   show: bool = True):
    """
    3D Earth-centred plot showing all trajectories.
    Earth is drawn as a sphere at the origin.
    """
    fig = plt.figure(figsize=(12, 9), facecolor=SPACE_BG)
    ax  = fig.add_subplot(111, projection="3d")
    ax.set_facecolor(SPACE_BG)

    # ── Draw Earth sphere ─────────────────────────────
    u, v = np.mgrid[0:2*np.pi:60j, 0:np.pi:30j]
    r    = EARTH_RADIUS * M_TO_KM           # km
    xs   = r * np.cos(u) * np.sin(v)
    ys   = r * np.sin(u) * np.sin(v)
    zs   = r * np.cos(v)
    ax.plot_surface(xs, ys, zs, color="#0a3060", alpha=0.4, linewidth=0)

    # ── Draw equator ring ─────────────────────────────
    theta = np.linspace(0, 2*np.pi, 100)
    ax.plot(r*np.cos(theta), r*np.sin(theta), np.zeros_like(theta),
            color=CYAN, alpha=0.3, linewidth=0.8, linestyle="--")

    # ── Draw trajectories ─────────────────────────────
    for idx, (name, traj) in enumerate(trajectories.items()):
        color = OBJECT_COLORS[idx % len(OBJECT_COLORS)]
        pos_km = traj.positions * M_TO_KM

        # Orbit path
        ax.plot(pos_km[:, 0], pos_km[:, 1], pos_km[:, 2],
                color=color, linewidth=1.2, alpha=0.85, label=name)

        # Start marker
        ax.scatter(*pos_km[0], s=60, c=color, marker="o", zorder=5,
                   edgecolors="white", linewidths=0.5)

        # Current position (last point)
        ax.scatter(*pos_km[-1], s=80, c=color, marker="^", zorder=5,
                   edgecolors="white", linewidths=0.5)

    # ── Mark TCA positions ────────────────────────────
    if report:
        for event in report.conjunctions:
            if event.risk_level in (RiskLevel.CRITICAL, RiskLevel.HIGH):
                pa = event.position_a_tca * M_TO_KM
                pb = event.position_b_tca * M_TO_KM
                mid = (pa + pb) / 2

                # Line between objects at TCA
                ax.plot([pa[0], pb[0]], [pa[1], pb[1]], [pa[2], pb[2]],
                        color="#ff1744", linewidth=2, linestyle="-", alpha=0.9)

                # Warning marker at midpoint
                ax.scatter(*mid, s=120, c="#ff1744", marker="X", zorder=6,
                           edgecolors="white", linewidths=0.8)

    # ── Formatting ────────────────────────────────────
    lim = (EARTH_RADIUS + 1_500_000) * M_TO_KM
    ax.set_xlim(-lim, lim); ax.set_ylim(-lim, lim); ax.set_zlim(-lim, lim)
    ax.set_xlabel("X (km)", labelpad=8)
    ax.set_ylabel("Y (km)", labelpad=8)
    ax.set_zlabel("Z (km)", labelpad=8)
    ax.set_title("Orbital Trajectories — ECI Frame", color=CYAN,
                 fontsize=13, pad=15)

    legend = ax.legend(loc="upper left", framealpha=0.3,
                        facecolor=PANEL_BG, edgecolor=CYAN,
                        labelcolor=TEXT_COLOR, fontsize=9)
    ax.grid(True, alpha=0.2)
    plt.tight_layout()

    _save_or_show(fig, save_path, show)
    return fig


# ══════════════════════════════════════════════════════
# 2. DISTANCE OVER TIME
# ══════════════════════════════════════════════════════

def plot_distance_over_time(
    trajectories: dict[str, TrajectoryResult],
    detector,
    object_pairs: list[tuple[str, str]] = None,
    save_path: str = None,
    show: bool = True,
):
    """
    Plot distance between object pairs over time.
    Shows risk threshold bands.
    """
    names = list(trajectories.keys())
    if object_pairs is None:
        object_pairs = [(names[i], names[j])
                        for i in range(len(names))
                        for j in range(i+1, len(names))]

    fig, ax = plt.subplots(figsize=(12, 5), facecolor=SPACE_BG)
    ax.set_facecolor(PANEL_BG)

    from config import CRITICAL_DIST_M, HIGH_DIST_M, MEDIUM_DIST_M, LOW_DIST_M

    # ── Risk bands ────────────────────────────────────
    x_max = max(t.times[-1] / 60 for t in trajectories.values())

    risk_bands = [
        (0,                   CRITICAL_DIST_M * M_TO_KM, "#ff174420", "CRITICAL"),
        (CRITICAL_DIST_M,     HIGH_DIST_M,                "#ff6d0020", "HIGH"),
        (HIGH_DIST_M,         MEDIUM_DIST_M,              "#ffd60015", "MEDIUM"),
        (MEDIUM_DIST_M,       LOW_DIST_M,                 "#00e67610", "LOW"),
    ]
    for lo, hi, color, label in risk_bands:
        ax.axhspan(lo * M_TO_KM, hi * M_TO_KM, alpha=1, color=color)
        ax.text(x_max * 0.98, (lo + hi) / 2 * M_TO_KM,
                label, ha="right", va="center",
                fontsize=8, color=TEXT_COLOR, alpha=0.6)

    # ── Plot distance curves ───────────────────────────
    for idx, (name_a, name_b) in enumerate(object_pairs):
        color = OBJECT_COLORS[idx % len(OBJECT_COLORS)]
        times, dists = detector.compute_distance_series(
            trajectories[name_a], trajectories[name_b]
        )
        times_min = times / 60

        ax.plot(times_min, dists * M_TO_KM,
                color=color, linewidth=1.8, alpha=0.9,
                label=f"{name_a} ↔ {name_b}")

        # Mark minimum
        min_idx = np.argmin(dists)
        ax.scatter(times_min[min_idx], dists[min_idx] * M_TO_KM,
                   s=80, c=color, marker="v", zorder=5,
                   edgecolors="white", linewidths=0.5)

        # Annotate TCA
        ax.annotate(
            f"TCA: {dists[min_idx]*M_TO_KM:.3f} km",
            xy=(times_min[min_idx], dists[min_idx] * M_TO_KM),
            xytext=(times_min[min_idx] + x_max * 0.03,
                    dists[min_idx] * M_TO_KM + 0.5),
            fontsize=8, color=color, alpha=0.9,
            arrowprops=dict(arrowstyle="->", color=color, lw=1.0),
        )

    # ── Threshold lines ────────────────────────────────
    for dist, label, color in [
        (CRITICAL_DIST_M, "CRITICAL", "#ff1744"),
        (HIGH_DIST_M,     "HIGH",     "#ff6d00"),
        (MEDIUM_DIST_M,   "MEDIUM",   "#ffd600"),
    ]:
        ax.axhline(dist * M_TO_KM, color=color, linestyle="--",
                   linewidth=0.8, alpha=0.6)

    ax.set_xlabel("Time (minutes)", fontsize=11)
    ax.set_ylabel("Distance (km)", fontsize=11)
    ax.set_title("Object Separation vs Time", color=CYAN, fontsize=13)
    ax.legend(loc="upper right", framealpha=0.3, facecolor=PANEL_BG,
              edgecolor=CYAN, fontsize=9)
    ax.grid(True, alpha=0.3)
    ax.set_xlim(0, x_max)
    ax.set_ylim(bottom=0)

    plt.tight_layout()
    _save_or_show(fig, save_path, show)
    return fig


# ══════════════════════════════════════════════════════
# 3. ALTITUDE OVER TIME
# ══════════════════════════════════════════════════════

def plot_altitudes(trajectories: dict[str, TrajectoryResult],
                   save_path: str = None, show: bool = True):
    """Plot altitude vs time for all objects."""
    fig, ax = plt.subplots(figsize=(12, 4), facecolor=SPACE_BG)
    ax.set_facecolor(PANEL_BG)

    for idx, (name, traj) in enumerate(trajectories.items()):
        color = OBJECT_COLORS[idx % len(OBJECT_COLORS)]
        times_min = traj.times / 60
        ax.plot(times_min, traj.altitudes_km,
                color=color, linewidth=1.5, alpha=0.9, label=name)

    ax.set_xlabel("Time (minutes)", fontsize=11)
    ax.set_ylabel("Altitude (km)", fontsize=11)
    ax.set_title("Altitude vs Time", color=CYAN, fontsize=13)
    ax.legend(framealpha=0.3, facecolor=PANEL_BG, edgecolor=CYAN, fontsize=9)
    ax.grid(True, alpha=0.3)

    plt.tight_layout()
    _save_or_show(fig, save_path, show)
    return fig


# ══════════════════════════════════════════════════════
# 4. FULL DASHBOARD
# ══════════════════════════════════════════════════════

def plot_dashboard(trajectories: dict[str, TrajectoryResult],
                   report: CollisionReport,
                   detector,
                   save_path: str = "outputs/collision_dashboard.png",
                   show: bool = True):
    """
    Combined 2×2 dashboard showing all analysis plots.
    """
    fig = plt.figure(figsize=(18, 12), facecolor=SPACE_BG)
    fig.suptitle("🛰️  Space Debris Collision Analysis Dashboard",
                 color=CYAN, fontsize=15, fontweight="bold", y=0.98)

    names = list(trajectories.keys())
    pairs = [(names[i], names[j])
             for i in range(len(names)) for j in range(i+1, len(names))]

    # ── Plot 1: 3D Orbit (top-left) ────────────────────
    ax1 = fig.add_subplot(2, 2, 1, projection="3d")
    ax1.set_facecolor(SPACE_BG)
    r = EARTH_RADIUS * M_TO_KM
    u, v = np.mgrid[0:2*np.pi:40j, 0:np.pi:20j]
    ax1.plot_surface(r*np.cos(u)*np.sin(v), r*np.sin(u)*np.sin(v),
                     r*np.cos(v), color="#0a3060", alpha=0.4, linewidth=0)
    for idx, (name, traj) in enumerate(trajectories.items()):
        pos_km = traj.positions * M_TO_KM
        ax1.plot(pos_km[:, 0], pos_km[:, 1], pos_km[:, 2],
                 color=OBJECT_COLORS[idx], linewidth=1.0, alpha=0.8, label=name)
        ax1.scatter(*pos_km[0], s=40, c=OBJECT_COLORS[idx], marker="o")
    lim = (EARTH_RADIUS + 1_200_000) * M_TO_KM
    ax1.set_xlim(-lim, lim); ax1.set_ylim(-lim, lim); ax1.set_zlim(-lim, lim)
    ax1.set_title("3D Orbital Trajectories", color=CYAN, fontsize=10)
    ax1.legend(fontsize=7, loc="upper left",
               framealpha=0.3, facecolor=PANEL_BG, edgecolor=CYAN)

    # ── Plot 2: Distance over time (top-right) ─────────
    ax2 = fig.add_subplot(2, 2, 2)
    ax2.set_facecolor(PANEL_BG)
    from config import CRITICAL_DIST_M, HIGH_DIST_M, MEDIUM_DIST_M
    for lo, hi, color in [
        (0, CRITICAL_DIST_M, "#ff174420"),
        (CRITICAL_DIST_M, HIGH_DIST_M, "#ff6d0020"),
        (HIGH_DIST_M, MEDIUM_DIST_M, "#ffd60015"),
    ]:
        ax2.axhspan(lo*M_TO_KM, hi*M_TO_KM, color=color)
    for idx, (na, nb) in enumerate(pairs):
        times, dists = detector.compute_distance_series(trajectories[na], trajectories[nb])
        ax2.plot(times/60, dists*M_TO_KM,
                 color=OBJECT_COLORS[idx], linewidth=1.5, label=f"{na}↔{nb}")
        min_i = np.argmin(dists)
        ax2.scatter(times[min_i]/60, dists[min_i]*M_TO_KM,
                    s=60, c=OBJECT_COLORS[idx], marker="v", zorder=5)
    ax2.set_xlabel("Time (min)"); ax2.set_ylabel("Distance (km)")
    ax2.set_title("Separation vs Time", color=CYAN, fontsize=10)
    ax2.legend(fontsize=7, framealpha=0.3, facecolor=PANEL_BG, edgecolor=CYAN)
    ax2.grid(True, alpha=0.3); ax2.set_ylim(bottom=0)

    # ── Plot 3: Altitude (bottom-left) ────────────────
    ax3 = fig.add_subplot(2, 2, 3)
    ax3.set_facecolor(PANEL_BG)
    for idx, (name, traj) in enumerate(trajectories.items()):
        ax3.plot(traj.times/60, traj.altitudes_km,
                 color=OBJECT_COLORS[idx], linewidth=1.5, label=name)
    ax3.set_xlabel("Time (min)"); ax3.set_ylabel("Altitude (km)")
    ax3.set_title("Altitude vs Time", color=CYAN, fontsize=10)
    ax3.legend(fontsize=7, framealpha=0.3, facecolor=PANEL_BG, edgecolor=CYAN)
    ax3.grid(True, alpha=0.3)

    # ── Plot 4: Risk summary (bottom-right) ────────────
    ax4 = fig.add_subplot(2, 2, 4)
    ax4.set_facecolor(PANEL_BG)
    ax4.axis("off")

    risk_text = [
        f"{'COLLISION ANALYSIS REPORT':^40}",
        f"{'─'*40}",
        f"Objects   : {', '.join(report.objects_checked)}",
        f"Duration  : {report.simulation_hours:.1f} hours",
        f"Events    : {len(report.conjunctions)} conjunction(s)",
        f"Critical  : {report.n_critical}",
        f"High Risk : {report.n_high}",
        f"{'─'*40}",
    ]
    if report.conjunctions:
        for c in sorted(report.conjunctions, key=lambda x: x.miss_distance_m)[:4]:
            icon = {"CRITICAL":"🚨","HIGH":"🔴","MEDIUM":"🟡","LOW":"🟢","SAFE":"✅"}
            risk_text.append(
                f"{icon.get(c.risk_level.value,'?')} {c.object_a}↔{c.object_b}\n"
                f"   Miss: {c.miss_distance_km:.3f}km  "
                f"TCA: {c.tca_minutes:.1f}min  "
                f"Pc: {c.collision_prob*100:.3f}%"
            )
    else:
        risk_text.append("✅ No conjunction events detected")

    for i, line in enumerate(risk_text):
        color = CYAN if i < 2 else TEXT_COLOR
        ax4.text(0.05, 0.95 - i * 0.09, line,
                 transform=ax4.transAxes,
                 fontsize=8, color=color, verticalalignment="top",
                 fontfamily="monospace")

    plt.tight_layout(rect=[0, 0, 1, 0.96])
    _save_or_show(fig, save_path, show)
    return fig


# ── Helper ────────────────────────────────────────────

def _save_or_show(fig, save_path, show):
    import os
    if save_path:
        os.makedirs(os.path.dirname(save_path) if os.path.dirname(save_path) else ".", exist_ok=True)
        fig.savefig(save_path, dpi=130, bbox_inches="tight",
                    facecolor=fig.get_facecolor())
        print(f"  💾 Saved: {save_path}")
    if show:
        plt.show()
    plt.close(fig)