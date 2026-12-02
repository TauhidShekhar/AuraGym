import mongoose from 'mongoose';
import env from './env.js';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersRegistered = false;

function registerConnectionListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    const dbName = mongoose.connection.name || 'default';
    console.info(`MongoDB connected (database: ${dbName})`);
  });

  mongoose.connection.on('reconnected', () => {
    const dbName = mongoose.connection.name || 'default';
    console.info(`MongoDB reconnected (database: ${dbName})`);
  });

  mongoose.connection.on('disconnected', () => {
    if (env.NODE_ENV !== 'test') {
      console.warn('MongoDB disconnected.');
    }
  });

  mongoose.connection.on('error', (err) => {
    // Log error reason safely without ever printing connection URI or credentials
    console.error('MongoDB connection error:', err?.message || 'Unknown database error');
  });
}

export function getDbHealthStatus() {
  const readyState = mongoose.connection.readyState;
  return {
    configured: Boolean(env.MONGODB_URI),
    connected: readyState === 1,
    readyState,
    state: READY_STATE_LABELS[readyState] || 'unknown',
    name: readyState === 1 ? mongoose.connection.name || null : null,
  };
}

export const connectDB = async (uriOverride = '') => {
  const uri = (uriOverride || env.MONGODB_URI || '').trim();

  if (!uri) {
    if (env.NODE_ENV === 'production') {
      throw new Error('MONGODB_URI must be configured in production.');
    }
    console.info('MONGODB_URI is not configured yet. Skipping database connection.');
    return null;
  }

  registerConnectionListeners();

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: env.DB_SERVER_SELECTION_TIMEOUT_MS,
    connectTimeoutMS: env.DB_CONNECT_TIMEOUT_MS,
    socketTimeoutMS: env.DB_SOCKET_TIMEOUT_MS,
    maxPoolSize: 10,
    minPoolSize: 1,
    autoIndex: env.NODE_ENV !== 'production',
  });

  return conn;
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};
