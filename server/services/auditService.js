import AuditLog from '../models/AuditLog.js';

export async function recordAuditLog({ actorId, action, targetType, targetId = '', changes = null, req = null }) {
  try {
    if (!actorId) return null;
    return await AuditLog.create({
      actorId,
      action,
      targetType,
      targetId: String(targetId || ''),
      changes,
      ipAddress: req?.ip || '',
    });
  } catch (err) {
    console.error('AuditLog write failed:', err.message);
    return null;
  }
}
