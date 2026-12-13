const mongoose = require('mongoose');

let dbState = {
  connected: false,
  mode: 'initializing',
  uri: null,
  error: null,
};

/**
 * Connects to MongoDB using Mongoose.
 * Falls back gracefully to local JSON storage if a MongoDB daemon is not running locally,
 * so the API remains usable while preserving full Mongoose schemas for MongoDB deployments.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ad_budget_optimizer';
  dbState.uri = uri;

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2500,
    });
    dbState.connected = true;
    dbState.mode = 'mongodb';
    dbState.error = null;
    console.log(`[DB] Connected to MongoDB: ${uri}`);
  } catch (err) {
    dbState.connected = false;
    dbState.mode = 'local-fallback';
    dbState.error = err.message;
    console.warn(`[DB] MongoDB unavailable (${err.message}). Using local JSON persistence fallback.`);
  }

  return dbState;
}

function getDBStatus() {
  return { ...dbState };
}

module.exports = { connectDB, getDBStatus };
