/**
 * src/models/Alert.js
 * Mongoose schema & model for mission alerts.
 * Covers collision warnings, signal anomalies, maintenance flags, etc.
 */

const mongoose = require("mongoose");

const AlertSchema = new mongoose.Schema(
  {
    alertId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    title:   { type: String, required: true },
    message: { type: String, required: true },

    severity: {
      type: String,
      enum: ["Low", "Medium", "High", "Critical"],
      required: true,
      default: "Low",
    },

    category: {
      type: String,
      enum: ["Collision", "Signal", "Maintenance", "Orbit", "Fuel", "Weather", "System"],
      required: true,
    },

    // Optional: which satellite triggered this alert
    satellite: { type: mongoose.Schema.Types.ObjectId, ref: "Satellite" },
    // Optional: which debris object is involved
    debris:    { type: mongoose.Schema.Types.ObjectId, ref: "Debris" },

    // Collision-specific fields
    collision: {
      etaSeconds:     { type: Number },   // seconds until predicted closest approach
      probability:    { type: Number },   // 0–100
      distanceKm:     { type: Number },
    },

    // Acknowledgement tracking
    acknowledged:   { type: Boolean, default: false },
    acknowledgedBy: { type: String },
    acknowledgedAt: { type: Date },

    // Auto-resolve after a time window (e.g. orbit manoeuvre complete)
    resolved:   { type: Boolean, default: false },
    resolvedAt: { type: Date },

    expiresAt: { type: Date },   // TTL for auto-expiry
  },
  {
    timestamps: true,  // createdAt = time alert was raised
    toJSON:  { virtuals: true },
    toObject:{ virtuals: true },
  }
);

// ── Indexes ────────────────────────────────────────────
AlertSchema.index({ severity: 1, acknowledged: 1 });
AlertSchema.index({ category: 1 });
AlertSchema.index({ createdAt: -1 });

// ── Virtual: age of alert in minutes ──────────────────
AlertSchema.virtual("ageMinutes").get(function () {
  return Math.floor((Date.now() - this.createdAt) / 60000);
});

module.exports = mongoose.model("Alert", AlertSchema);