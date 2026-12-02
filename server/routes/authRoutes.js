import { Router } from 'express';
import {
  changePassword,
  forgotPassword,
  getMe,
  getSessionStatus,
  login,
  logout,
  register,
  resendVerification,
  resetPassword,
  updateProfile,
  verifyEmail,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { issueCsrfToken } from '../middleware/csrfMiddleware.js';
import { authActionRateLimiter, loginRateLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  updateProfileSchema,
  verifyEmailSchema,
} from '../validators/authValidator.js';

const router = Router();

router.get('/csrf-token', issueCsrfToken);
router.get('/session', getSessionStatus);
router.post('/register', authActionRateLimiter, validateBody(registerSchema), register);
router.post('/login', loginRateLimiter, validateBody(loginSchema), login);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);
router.patch('/profile', requireAuth, validateBody(updateProfileSchema), updateProfile);
router.patch('/change-password', requireAuth, validateBody(changePasswordSchema), changePassword);
router.post('/forgot-password', authActionRateLimiter, validateBody(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', authActionRateLimiter, validateBody(resetPasswordSchema), resetPassword);
router.post('/verify-email', authActionRateLimiter, validateBody(verifyEmailSchema), verifyEmail);
router.post('/resend-verification', authActionRateLimiter, validateBody(resendVerificationSchema), resendVerification);

export default router;
