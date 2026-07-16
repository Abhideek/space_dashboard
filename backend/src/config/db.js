const mongoose = require("mongoose");
const logger   = require("../utils/logger");

const MAX_RETRIES = 5;
let   retries     = 0;

const connectDB = async () => {
  while (retries < MAX_RETRIES) {
    try {
      const conn = await mongoose.connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });
      logger.info(`✅ MongoDB connected: ${conn.connection.host}`);
      mongoose.connection.on("error",        (err) => logger.error(`MongoDB error: ${err}`));
      mongoose.connection.on("disconnected", ()    => logger.warn("MongoDB disconnected"));
      return;
    } catch (err) {
      retries++;
      logger.error(`MongoDB connection attempt ${retries}/${MAX_RETRIES} failed: ${err.message}`);
      if (retries >= MAX_RETRIES) {
        logger.error("Max retries reached — exiting process");
        process.exit(1);
      }
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
};

module.exports = connectDB;