const mongoose = require('mongoose');

/**
 * Connects to MongoDB using Mongoose.
 * Kept as its own module so server.js and test setup can both reuse it
 * without duplicating connection logic.
 */
async function connectDB(uri) {
  try {
    await mongoose.connect(uri);
    console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }
}

module.exports = connectDB;
