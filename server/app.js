import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import env from './config/env.js';
import { getDbHealthStatus } from './config/db.js';
import { getRazorpayModeStatus } from './config/razorpay.js';
import authRoutes from './routes/authRoutes.js';
import planRoutes from './routes/planRoutes.js';
import membershipRoutes from './routes/membershipRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import trainerRoutes from './routes/trainerRoutes.js';
import galleryRoutes from './routes/galleryRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import publicTrainingRoutes from './routes/publicTrainingRoutes.js';
import memberTrainingRoutes from './routes/memberTrainingRoutes.js';
import trainerPortalRoutes from './routes/trainerPortalRoutes.js';
import adminTrainingRoutes from './routes/adminTrainingRoutes.js';
import { csrfProtection } from './middleware/csrfMiddleware.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';
import { handleRazorpayWebhook } from './webhooks/razorpayWebhook.js';

const app = express();

if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        return callback(null, true);
      }
      const normalized = origin.replace(/\/+$/, '');
      if (env.allowedCorsOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  })
);

// Raw body must be captured BEFORE express.json() for Razorpay HMAC webhook signature verification
app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json', limit: '1mb' }),
  handleRazorpayWebhook
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get('/api/health', (_req, res) => {
  const dbHealth = getDbHealthStatus();
  const rzpHealth = getRazorpayModeStatus();
  const isHealthy = dbHealth.connected;

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    status: isHealthy ? 'ok' : 'degraded',
    message: isHealthy ? 'Aura Gym API and MongoDB are healthy' : 'Database connection is unavailable',
    environment: env.NODE_ENV,
    database: {
      configured: dbHealth.configured,
      connected: dbHealth.connected,
      readyState: dbHealth.readyState,
      state: dbHealth.state,
      name: dbHealth.name,
    },
    payments: rzpHealth,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', csrfProtection);
app.use('/api/auth', authRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/memberships', membershipRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/trainers', trainerRoutes);
app.use('/api/gallery', galleryRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/training/public', publicTrainingRoutes);
app.use('/api/training/my', memberTrainingRoutes);
app.use('/api/trainer-portal', trainerPortalRoutes);
app.use('/api/admin/training', adminTrainingRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
