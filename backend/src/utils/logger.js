/**
 * src/utils/logger.js
 * Winston logger — writes to console and rotating log files.
 */

const { createLogger, format, transports } = require("winston");
const { combine, timestamp, colorize, printf, errors } = format;

const logFormat = printf(({ level, message, timestamp, stack }) => {
  return `${timestamp} [${level}]: ${stack || message}`;
});

const logger = createLogger({
  level: process.env.NODE_ENV === "production" ? "info" : "debug",
  format: combine(
    timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    errors({ stack: true }),
    logFormat
  ),
  transports: [
    // Console (colourised in dev)
    new transports.Console({
      format: combine(colorize(), timestamp({ format: "HH:mm:ss" }), logFormat),
    }),
    // Error-only log file
    new transports.File({ filename: "logs/error.log", level: "error" }),
    // Combined log file
    new transports.File({ filename: "logs/combined.log" }),
  ],
});

// Allow morgan to write HTTP logs through winston
logger.http = (msg) => logger.log("http", msg);

module.exports = logger;