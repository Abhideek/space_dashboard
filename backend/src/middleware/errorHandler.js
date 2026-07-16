/**
 * src/middleware/errorHandler.js
 * Global Express error-handling middleware.
 * Must have exactly 4 parameters: (err, req, res, next).
 *
 * Catches all errors thrown or passed via next(err) in routes/controllers.
 * Maps known error types to proper HTTP status codes.
 */

const logger = require("../utils/logger");

const errorHandler = (err, req, res, _next) => {
  // Log the full error stack in non-production environments
  if (process.env.NODE_ENV !== "production") {
    logger.error(`${err.name}: ${err.message}\n${err.stack}`);
  } else {
    logger.error(`${err.name}: ${err.message}`);
  }

  // ── Map error types to HTTP status codes ───────────
  let statusCode = err.status || err.statusCode || 500;
  let message    = err.message || "Internal Server Error";

  // Mongoose validation error
  if (err.name === "ValidationError") {
    statusCode = 400;
    message    = Object.values(err.errors).map((e) => e.message).join(", ");
  }

  // Mongoose duplicate key (unique index violation)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue)[0];
    message    = `Duplicate value for field: ${field}`;
  }

  // Mongoose invalid ObjectId
  if (err.name === "CastError") {
    statusCode = 400;
    message    = `Invalid value for field: ${err.path}`;
  }

  // Mongoose document not found
  if (err.name === "DocumentNotFoundError") {
    statusCode = 404;
  }

  // JWT / auth errors (for future auth middleware)
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    statusCode = 401;
    message    = "Invalid or expired token";
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

module.exports = errorHandler;