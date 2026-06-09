const AuditLog = require('../models/AuditLog');

/**
 * Fire-and-forget audit trail writer — failures here must never block the
 * admin action that triggered them, so errors are swallowed (and logged).
 */
const recordAudit = async ({ actor, action, entityType, entityId, entityLabel, before, after, message, req }) => {
  try {
    await AuditLog.create({
      actor: actor?._id || actor,
      actorName: actor?.name,
      actorRole: actor?.role,
      action,
      entityType,
      entityId,
      entityLabel,
      before,
      after,
      message,
      ip: req?.ip,
    });
  } catch (err) {
    console.error('Audit log write failed:', err.message);
  }
};

module.exports = { recordAudit };
