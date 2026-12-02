import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import env from '../config/env.js';
import User from '../models/User.js';
import PasswordResetToken from '../models/PasswordResetToken.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateSecureToken, hashToken } from '../utils/cryptoHelper.js';
import { AUTH_COOKIE_NAME } from '../middleware/authMiddleware.js';
import {
  isEmailConfigured,
  sendPasswordResetEmail,
  sendVerificationEmail,
} from '../services/emailService.js';
import { recordAuditLog } from '../services/auditService.js';
import { createAdminNotification } from '../services/notificationService.js';

const BCRYPT_ROUNDS = 12;
const RESET_TTL_MS = 30 * 60 * 1000;
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;

function ensureDbConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(503, 'Database is not connected. Configure MONGODB_URI in server/.env.');
  }
}

function getAuthCookieOptions() {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  };
}

function signAuthToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN || '1d',
  });
}

export const register = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { name, email, phone, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const rawVerificationToken = generateSecureToken(32);
  const emailVerificationTokenHash = hashToken(rawVerificationToken);

  const user = await User.create({
    name,
    email,
    phone,
    passwordHash,
    role: 'member', // Never allow public registration to assign admin role
    isEmailVerified: false,
    isActive: true,
    emailVerificationTokenHash,
    emailVerificationExpiresAt: new Date(Date.now() + VERIFY_TTL_MS),
  });

  let emailResult = { configured: false, delivered: false };
  try {
    emailResult = await sendVerificationEmail({
      to: user.email,
      name: user.name,
      rawToken: rawVerificationToken,
    });
  } catch (err) {
    console.error('Verification email dispatch failed:', err.message);
  }

  if (!env.EMAIL_VERIFICATION_REQUIRED) {
    const token = signAuthToken(user);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  }

  await Promise.all([
    import('../models/TrainingEnrollment.js').then((m) =>
      m.default.updateMany({ userId: null, 'guestInfo.email': user.email }, { $set: { userId: user._id } })
    ),
    import('../models/TrainingBooking.js').then((m) =>
      m.default.updateMany({ userId: null, 'guestInfo.email': user.email }, { $set: { userId: user._id } })
    ),
  ]).catch(() => {});

  await createAdminNotification({
    type: 'member',
    title: 'New Member Registered',
    message: `${user.name} (${user.email}) created a member account.`,
    severity: 'info',
    link: `/admin/members/${user._id}`,
    metadata: { userId: String(user._id) },
  });

  res.status(201).json(
    new ApiResponse(201, 'Member account created successfully.', {
      user: user.toSafeJSON(),
      requiresEmailVerification: env.EMAIL_VERIFICATION_REQUIRED,
      emailVerificationSent: emailResult.delivered,
      emailServiceConfigured: emailResult.configured,
    })
  );
});

export const login = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account is deactivated. Please contact Aura Gym support.');
  }

  if (env.EMAIL_VERIFICATION_REQUIRED && !user.isEmailVerified) {
    throw new ApiError(403, 'Please verify your email address before signing in.');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  await recordAuditLog({
    actorId: user._id,
    action: 'USER_LOGIN',
    targetType: 'User',
    targetId: user._id,
    changes: { role: user.role },
    req,
  });

  const token = signAuthToken(user);
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

  res.status(200).json(
    new ApiResponse(200, 'Login successful.', {
      user: user.toSafeJSON(),
    })
  );
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (token && mongoose.connection.readyState === 1) {
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET);
      if (decoded?.sub) {
        await User.updateOne({ _id: decoded.sub }, { $set: { lastLogoutAt: new Date() } });
        await recordAuditLog({
          actorId: decoded.sub,
          action: 'USER_LOGOUT',
          targetType: 'User',
          targetId: decoded.sub,
          changes: {},
          req,
        });
      }
    } catch {
      // Ignore invalid token on logout cleanup
    }
  }

  const { maxAge: _ignored, ...clearOptions } = getAuthCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, clearOptions);

  res.status(200).json(new ApiResponse(200, 'Logged out successfully.'));
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json(
    new ApiResponse(200, 'Authenticated user retrieved.', {
      user: req.user,
    })
  );
});

export const getSessionStatus = asyncHandler(async (req, res) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token || mongoose.connection.readyState !== 1) {
    return res.status(200).json(
      new ApiResponse(200, 'No active session.', {
        authenticated: false,
        user: null,
      })
    );
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.sub);
    if (!user || !user.isActive) {
      return res.status(200).json(
        new ApiResponse(200, 'No active session.', {
          authenticated: false,
          user: null,
        })
      );
    }

    return res.status(200).json(
      new ApiResponse(200, 'Active session verified.', {
        authenticated: true,
        user: user.toSafeJSON(),
      })
    );
  } catch {
    return res.status(200).json(
      new ApiResponse(200, 'Session expired.', {
        authenticated: false,
        user: null,
      })
    );
  }
});

export const forgotPassword = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { email } = req.body;

  const smtpConfigured = isEmailConfigured();
  const user = await User.findOne({ email, isActive: true });

  if (user) {
    await PasswordResetToken.deleteMany({ userId: user._id, usedAt: null });

    const rawResetToken = generateSecureToken(32);
    await PasswordResetToken.create({
      userId: user._id,
      tokenHash: hashToken(rawResetToken),
      expiresAt: new Date(Date.now() + RESET_TTL_MS),
    });

    if (smtpConfigured) {
      try {
        await sendPasswordResetEmail({
          to: user.email,
          name: user.name,
          rawToken: rawResetToken,
        });
      } catch (err) {
        console.error('Password reset email dispatch failed:', err.message);
      }
    }
  }

  const message = smtpConfigured
    ? 'If an active account with that email exists, password reset instructions have been sent.'
    : 'If an active account with that email exists, a reset request was recorded, but SMTP email delivery is not configured on this server.';

  res.status(200).json(
    new ApiResponse(200, message, {
      emailDeliveryConfigured: smtpConfigured,
    })
  );
});

export const resetPassword = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { token, password } = req.body;

  const tokenHash = hashToken(token);
  const resetDoc = await PasswordResetToken.findOneAndUpdate(
    {
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: { usedAt: new Date() },
    },
    { new: true }
  );

  if (!resetDoc) {
    throw new ApiError(400, 'Password reset link is invalid, expired, or has already been used.');
  }

  const user = await User.findById(resetDoc.userId).select('+passwordHash');
  if (!user || !user.isActive) {
    throw new ApiError(400, 'Unable to reset password for this account.');
  }

  user.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await user.save();

  const { maxAge: _ignored, ...clearOptions } = getAuthCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, clearOptions);

  res.status(200).json(new ApiResponse(200, 'Password has been reset successfully. Please sign in.'));
});

export const verifyEmail = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { token } = req.body;

  const tokenHash = hashToken(token);
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpiresAt: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpiresAt');

  if (!user) {
    throw new ApiError(400, 'Verification link is invalid or has expired.');
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpiresAt = null;
  await user.save();

  res.status(200).json(
    new ApiResponse(200, 'Email address verified successfully.', {
      user: user.toSafeJSON(),
    })
  );
});

export const resendVerification = asyncHandler(async (req, res) => {
  ensureDbConnected();

  const targetEmail = req.user?.email || req.body?.email;
  if (!targetEmail) {
    throw new ApiError(400, 'Email address is required.');
  }

  const smtpConfigured = isEmailConfigured();
  const user = await User.findOne({ email: targetEmail.toLowerCase().trim(), isActive: true });

  let delivered = false;
  if (user && !user.isEmailVerified) {
    const rawToken = generateSecureToken(32);
    user.emailVerificationTokenHash = hashToken(rawToken);
    user.emailVerificationExpiresAt = new Date(Date.now() + VERIFY_TTL_MS);
    await user.save();

    if (smtpConfigured) {
      try {
        const result = await sendVerificationEmail({
          to: user.email,
          name: user.name,
          rawToken,
        });
        delivered = result.delivered;
      } catch (err) {
        console.error('Resend verification email failed:', err.message);
      }
    }
  }

  const message = smtpConfigured
    ? 'If your account requires verification, a new verification email has been sent.'
    : 'Verification token generated, but SMTP email delivery is not configured on this server.';

  res.status(200).json(
    new ApiResponse(200, message, {
      emailDeliveryConfigured: smtpConfigured,
      emailVerificationSent: delivered,
    })
  );
});

export const updateProfile = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { name, phone, email, profileImage } = req.body;

  const user = await User.findById(req.user.id);
  if (!user || !user.isActive) {
    throw new ApiError(404, 'User account not found.');
  }

  let emailChanged = false;
  let verificationSent = false;

  if (email && email !== user.email) {
    const duplicate = await User.findOne({ email, _id: { $ne: user._id } });
    if (duplicate) {
      throw new ApiError(409, 'Another account with this email already exists.');
    }

    emailChanged = true;
    const rawToken = generateSecureToken(32);
    user.email = email;
    user.isEmailVerified = false;
    user.emailVerificationTokenHash = hashToken(rawToken);
    user.emailVerificationExpiresAt = new Date(Date.now() + VERIFY_TTL_MS);

    try {
      const emailRes = await sendVerificationEmail({
        to: user.email,
        name: name || user.name,
        rawToken,
      });
      verificationSent = emailRes.delivered;
    } catch (err) {
      console.error('Updated email verification dispatch failed:', err.message);
    }
  }

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (profileImage !== undefined) user.profileImage = profileImage;

  await user.save();

  res.status(200).json(
    new ApiResponse(
      200,
      emailChanged
        ? 'Profile updated. Please verify your updated email address.'
        : 'Profile updated successfully.',
      {
        user: user.toSafeJSON(),
        emailChanged,
        emailVerificationSent: verificationSent,
      }
    )
  );
});

export const changePassword = asyncHandler(async (req, res) => {
  ensureDbConnected();
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user.id).select('+passwordHash');
  if (!user || !user.isActive) {
    throw new ApiError(404, 'User account not found.');
  }

  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();

  res.status(200).json(new ApiResponse(200, 'Password updated successfully.'));
});
