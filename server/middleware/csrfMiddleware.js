import env from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { generateSecureToken, safeTimingEqual } from '../utils/cryptoHelper.js';

export const CSRF_COOKIE_NAME = 'aura_csrf_token';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function getCookieOptions() {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: false,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  };
}

export const issueCsrfToken = (_req, res) => {
  const token = generateSecureToken(24);
  res.cookie(CSRF_COOKIE_NAME, token, getCookieOptions());
  res.status(200).json({
    success: true,
    message: 'CSRF token issued',
    data: { csrfToken: token },
  });
};

export const csrfProtection = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  if (req.originalUrl.startsWith('/api/payments/webhook')) {
    return next();
  }

  const originHeader = req.get('origin');
  if (originHeader) {
    const normalizedOrigin = originHeader.replace(/\/+$/, '');
    if (!env.allowedCorsOrigins.includes(normalizedOrigin)) {
      return next(new ApiError(403, 'Cross-origin request blocked by CSRF policy'));
    }
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get('x-csrf-token');

  if (!cookieToken || !headerToken || !safeTimingEqual(cookieToken, headerToken)) {
    return next(new ApiError(403, 'Invalid or missing CSRF token'));
  }

  return next();
};
