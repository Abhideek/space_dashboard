/**
 * src/models/Debris.js
 * Mongoose schema & model for tracked space debris objects.
 */

const mongoose = require("mongoose");

const DebrisSchema = new mongoose.Schema(
  {
    debrisId: {
      type: String,
      required: [true, "debrisId is required"],
      unique: true,
      uppercase: true,
      trim: true,
    },

    // Physical characteristics
    size: {
      type: String,
      enum: ["Small", "Medium", "Large"],
      required: true,
    },
    // Estimated mass in kg (optional — often unknown)
    massKg: { type: Number },

    // Current position
    position: {
      latitude:  { type: Number, required: true },
      longitude: { type: Number, required: true },
      altitude:  { type: Number, required: true },   // km
    },

    // Velocity vector
    velocity: {
      speed:     { type: Number, required: true },   // km/s
      direction: { type: Number },                   // degrees (0–360)
    },

    // Risk assessment
    riskLevel: {
      type: String,
      enum: ["Low", "Medium", "High", "Critical"],
      required: true,
      default: "Low",
    },
    // Closest approach distance to any tracked satellite (km)
    closestApproachKm: { type: Number },

    // Known or estimated origin
    origin: { type: String, trim: true, default: "Unknown" },

    // Which satellites are at risk from this debris
    threatenedSatellites: [{ type: mongoose.Schema.Types.ObjectId, ref: "Satellite" }],

    // When first detected / catalogued
    detectedAt: { type: Date, default: Date.now },
    lastUpdated: { type: Date, default: Date.now },

    // NORAD catalog number if available
    noradId: { type: String },
  },
  {
    timestamps: true,
    toJSON:  { virtuals: true },
    toObject:{ virtuals: true },
  }
);

// ── Indexes ────────────────────────────────────────────
DebrisSchema.index({ riskLevel: 1 });
DebrisSchema.index({ "position.altitude": 1 });
DebrisSchema.index({ closestApproachKm: 1 });

// Auto-update lastUpdated on save
DebrisSchema.pre("save", function (next) {
  this.lastUpdated = new Date();
  next();
});

module.exports = mongoose.model("Debris", DebrisSchema);