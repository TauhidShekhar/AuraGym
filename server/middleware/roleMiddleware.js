import { ApiError } from '../utils/ApiError.js';
import { ADMIN_PANEL_ROLES, hasPermission } from '../config/permissions.js';

export const requireRole = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required'));
  }

  // Super Admin inherits admin privileges on legacy admin-only gates
  const expanded = new Set(allowedRoles);
  if (expanded.has('admin')) {
    expanded.add('super_admin');
  }

  if (!expanded.has(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to access this resource'));
  }

  return next();
};

export const requireAdminPanelAccess = (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required'));
  }
  if (!ADMIN_PANEL_ROLES.has(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to access this resource'));
  }
  return next();
};

export const requireTrainerPortalAccess = (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required'));
  }
  if (req.user.role !== 'trainer') {
    return next(new ApiError(403, 'Trainer account access required'));
  }
  return next();
};

export const requirePermission = (...requiredPermissions) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required'));
  }
  if (!ADMIN_PANEL_ROLES.has(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to access this resource'));
  }
  const allowed = requiredPermissions.some((perm) => hasPermission(req.user, perm));
  if (!allowed) {
    return next(new ApiError(403, 'Your role does not have permission for this action'));
  }
  return next();
};
