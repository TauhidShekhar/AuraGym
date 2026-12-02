import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import env from '../config/env.js';
import User from '../models/User.js';

export async function seedAdmin({
  connect = false,
  email = process.env.SEED_ADMIN_EMAIL,
  password = process.env.SEED_ADMIN_PASSWORD,
  name = process.env.SEED_ADMIN_NAME || 'Aura Gym Admin',
  phone = process.env.SEED_ADMIN_PHONE || '+91 9800000000',
} = {}) {
  if (!email || !password) {
    throw new Error(
      'SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD environment variables are required to provision an admin user.'
    );
  }

  if (password.length < 8) {
    throw new Error('SEED_ADMIN_PASSWORD must be at least 8 characters long.');
  }

  if (connect) {
    if (!env.MONGODB_URI) {
      throw new Error('MONGODB_URI must be set before provisioning an admin user.');
    }
    await mongoose.connect(env.MONGODB_URI);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return { created: false, email: existing.email, role: existing.role };
  }

  const resolvedRole = ['super_admin', 'admin'].includes(process.env.SEED_ADMIN_ROLE)
    ? process.env.SEED_ADMIN_ROLE
    : 'admin';

  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    passwordHash,
    role: resolvedRole,
    isEmailVerified: true,
    isActive: true,
  });

  return { created: true, email: admin.email, role: admin.role };
}

const isDirectRun = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

if (isDirectRun) {
  seedAdmin({ connect: true })
    .then((result) => {
      console.info(
        result.created
          ? `Provisioned admin account (${result.email}).`
          : `Admin account already exists for ${result.email} (role: ${result.role}).`
      );
      return mongoose.disconnect();
    })
    .catch((err) => {
      console.error('Failed to seed admin user:', err.message);
      process.exit(1);
    });
}
