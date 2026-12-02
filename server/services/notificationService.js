import Notification from '../models/Notification.js';

/**
 * Persists a fail-safe database notification for Admin, Trainer, or Member portals.
 */
export async function createNotification({
  type = 'system',
  title,
  message,
  severity = 'info',
  link = '/admin',
  targetRoles = ['super_admin', 'admin', 'staff'],
  targetUserId = null,
  metadata = {},
}) {
  try {
    if (!title || !message) return null;
    return await Notification.create({
      type,
      title: String(title).slice(0, 140),
      message: String(message).slice(0, 400),
      severity,
      link,
      targetRoles: targetUserId ? [] : targetRoles,
      targetUserId: targetUserId || null,
      metadata,
    });
  } catch (err) {
    console.warn('Notification logging failed:', err?.message || err);
    return null;
  }
}

export async function createAdminNotification(payload) {
  return createNotification(payload);
}
