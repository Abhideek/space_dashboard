const mongoose = require("mongoose");

const TelemetrySchema = new mongoose.Schema(
  {
    satellite: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Satellite",
      required: true,
    },
    satelliteId: { type: String, required: true },
    position: {
      latitude:  { type: Number, required: true },
      longitude: { type: Number, required: true },
      altitude:  { type: Number, required: true },
    },
    velocity:             { type: Number, required: true },
    heading:              { type: Number },
    collisionProbability: { type: Number, default: 0 },
    nearestDebrisKm:      { type: Number },
    health: {
      overall:  { type: Number },
      power:    { type: Number },
      comms:    { type: Number },
      thermal:  { type: Number },
    },
    signal:    { type: Number },
    fuelLevel: { type: Number },
    recordedAt: { type: Date, default: Date.now, index: true },
    expireAt: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  },
  { timestamps: false }
);

// Compound indexes for fast queries
TelemetrySchema.index({ satellite: 1, recordedAt: -1 });
TelemetrySchema.index({ satelliteId: 1, recordedAt: -1 });

// TTL index — auto-delete after 7 days
TelemetrySchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("Telemetry", TelemetrySchema);