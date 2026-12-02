import mongoose from 'mongoose';
import env from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedPlans } from './seedPlans.js';
import { seedSettings } from './seedSettings.js';
import { seedAdmin } from './seedAdmin.js';

export async function seedDatabase({ connect = false } = {}) {
  if (connect) {
    if (!env.MONGODB_URI) {
      throw new Error('MONGODB_URI must be configured before running seedDatabase.');
    }
    await connectDB();
  }

  const plansResult = await seedPlans({ connect: false });
  const settingsResult = await seedSettings({ connect: false });

  let adminResult = { skipped: true, reason: 'SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set' };
  if (process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
    adminResult = await seedAdmin({ connect: false });
  }

  return {
    database: mongoose.connection.name || null,
    plansResult,
    settingsResult,
    adminResult,
  };
}

const isDirectRun =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

if (isDirectRun) {
  seedDatabase({ connect: true })
    .then(async (summary) => {
      console.info('Idempotent database seed completed:', JSON.stringify(summary));
      await disconnectDB();
    })
    .catch(async (err) => {
      console.error('Database seed failed:', err.message);
      await disconnectDB().catch(() => {});
      process.exit(1);
    });
}
