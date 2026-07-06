const AuditLog = require('../models/AuditLog');

/**
 * Fire-and-forget audit trail writer — failures here must never block the
 * admin action that triggered them, so errors are swallowed (and logged).
 */
const recordAudit = async ({ actor, action, entityType, entityId, entityLabel, before, after, message, req }) => {
  try {
    const logEntry = await AuditLog.create({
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

    const io = req?.app?.get('io');
    if (io) io.to('admins').emit('audit:new', logEntry);
  } catch (err) {
    console.error('Audit log write failed:', err.message);
  }
};

module.exports = { recordAudit };
