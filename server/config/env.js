import crypto from 'crypto';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  CORS_ORIGINS: z.string().optional().default(''),
  MONGODB_URI: z.string().optional().default(''),
  DB_SERVER_SELECTION_TIMEOUT_MS: z.coerce.number().int().positive().default(10000),
  DB_CONNECT_TIMEOUT_MS: z.coerce.number().int().positive().default(10000),
  DB_SOCKET_TIMEOUT_MS: z.coerce.number().int().positive().default(45000),
  JWT_SECRET: z.string().optional().default(''),
  JWT_EXPIRES_IN: z.string().optional().default('1d'),
  EMAIL_VERIFICATION_REQUIRED: z
    .enum(['true', 'false'])
    .optional()
    .default('false')
    .transform((v) => v === 'true'),
  EMAIL_HOST: z.string().optional().default(''),
  EMAIL_PORT: z.coerce.number().int().positive().optional().default(587),
  EMAIL_USER: z.string().optional().default(''),
  EMAIL_PASSWORD: z.string().optional().default(''),
  EMAIL_FROM: z.string().optional().default(''),
  RAZORPAY_KEY_ID: z.string().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().optional().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(''),
  WEBHOOK_PROCESSING_TIMEOUT_MS: z.coerce.number().int().positive().default(60000),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const env = parsed.data;

const rawOrigins = [env.CLIENT_URL, ...(env.CORS_ORIGINS || '').split(',')]
  .map((item) => item.trim().replace(/\/+$/, ''))
  .filter(Boolean);

env.allowedCorsOrigins = Array.from(new Set(rawOrigins));

if (env.NODE_ENV === 'production') {
  const requiredInProd = ['MONGODB_URI', 'JWT_SECRET', 'CLIENT_URL'];
  const missing = requiredInProd.filter((key) => !env[key]);
  if (missing.length > 0) {
    console.error(`Missing required production environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }
}

if (Boolean(env.RAZORPAY_KEY_ID) !== Boolean(env.RAZORPAY_KEY_SECRET)) {
  console.error('Invalid Razorpay configuration: RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must both be set together.');
  process.exit(1);
}

if (env.NODE_ENV !== 'production' && env.RAZORPAY_KEY_ID.startsWith('rzp_live_')) {
  console.error('Refusing to start in non-production with live Razorpay credentials (rzp_live_). Use rzp_test_ keys.');
  process.exit(1);
}

if (!env.JWT_SECRET) {
  env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
  if (env.NODE_ENV !== 'test') {
    console.warn('Warning: JWT_SECRET is not set. Using an ephemeral runtime secret for this session.');
  }
}

export default env;
