import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { startExpiryScheduler, stopExpiryScheduler } from './jobs/expiryJob.js';
import app from './app.js';

let httpServer = null;
let isShuttingDown = false;

const shutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.info(`Received ${signal}. Closing Aura Gym server gracefully...`);

  const forceTimer = setTimeout(() => {
    console.error('Forced shutdown after 10s timeout.');
    process.exit(1);
  }, 10000);
  if (forceTimer.unref) forceTimer.unref();

  try {
    stopExpiryScheduler();

    if (httpServer) {
      await new Promise((resolve, reject) => {
        httpServer.close((err) => (err ? reject(err) : resolve()));
      });
      httpServer = null;
    }

    await disconnectDB();
    clearTimeout(forceTimer);
    console.info('Server and database connections closed cleanly.');
    process.exit(0);
  } catch (err) {
    console.error('Error during graceful shutdown:', err.message);
    process.exit(1);
  }
};

const startServer = async () => {
  try {
    const conn = await connectDB();
    if (env.MONGODB_URI && (!conn || conn.connection.readyState !== 1)) {
      throw new Error('Database connection did not reach connected state.');
    }

    if (conn) {
      startExpiryScheduler();
    }

    httpServer = app.listen(env.PORT, () => {
      console.info(`Aura Gym server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
    });
  } catch (err) {
    console.error('Startup aborted: failed to connect to MongoDB.', err?.message || err);
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
