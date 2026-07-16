/**
 * src/models/Satellite.js
 * Mongoose schema & model for active satellites.
 * Stores current position, orbital elements, and system health.
 */

const mongoose = require("mongoose");

const SatelliteSchema = new mongoose.Schema(
  {
    // Human-readable identifier e.g. "SAT-ALPHA-7"
    satelliteId: {
      type: String,
      required: [true, "satelliteId is required"],
      unique: true,
      uppercase: true,
      trim: true,
    },

    name: { type: String, required: true, trim: true },

    status: {
      type: String,
      enum: ["Active", "Maintenance", "Offline", "Decommissioned"],
      default: "Active",
    },

    // Current geographic position
    position: {
      latitude:  { type: Number, required: true, min: -90,  max: 90  },
      longitude: { type: Number, required: true, min: -180, max: 180 },
      altitude:  { type: Number, required: true, min: 0 },   // km
    },

    // Orbital mechanics
    orbit: {
      velocity:       { type: Number, required: true },  // km/s
      inclination:    { type: Number, required: true },  // degrees
      period:         { type: Number, required: true },  // minutes
      eccentricity:   { type: Number, default: 0 },
      apogee:         { type: Number },                   // km
      perigee:        { type: Number },                   // km
      raan:           { type: Number },                   // Right Ascension of Ascending Node (°)
    },

    // Onboard system health (0–100)
    health: {
      overall:    { type: Number, default: 100, min: 0, max: 100 },
      power:      { type: Number, default: 100 },
      comms:      { type: Number, default: 100 },
      thermal:    { type: Number, default: 100 },
      propulsion: { type: Number, default: 100 },
      payload:    { type: Number, default: 100 },
    },

    // Communications
    signal:     { type: Number },   // dBm
    fuelLevel:  { type: Number, min: 0, max: 100, default: 100 }, // %

    launchedAt: { type: Date },

    // Arbitrary metadata (mission name, operator, etc.)
    meta: { type: Map, of: String },
  },
  {
    timestamps: true,   // adds createdAt & updatedAt automatically
    toJSON:  { virtuals: true },
    toObject:{ virtuals: true },
  }
);

// ── Indexes ────────────────────────────────────────────
SatelliteSchema.index({ status: 1 });
SatelliteSchema.index({ "position.altitude": 1 });

// ── Virtual: is the satellite in LEO? ─────────────────
SatelliteSchema.virtual("isLEO").get(function () {
  return this.position.altitude < 2000;
});

module.exports = mongoose.model("Satellite", SatelliteSchema);