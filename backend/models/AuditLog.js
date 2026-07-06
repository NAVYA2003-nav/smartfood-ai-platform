const mongoose = require('mongoose');

const AUDIT_ACTIONS = [
  'user_updated',
  'user_suspended',
  'user_activated',
  'user_deleted',
  'user_role_changed',
  'user_status_changed',
  'ngo_approved',
  'ngo_rejected',
  'ngo_verified',
  'volunteer_assigned',
  'donation_status_changed',
  'delivery_status_changed',
  'report_exported',
  'admin_login',
];

const ENTITY_TYPES = ['user', 'ngo', 'volunteer', 'donor', 'donation', 'delivery', 'report', 'system'];

const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    actorName: { type: String, trim: true },
    actorRole: { type: String, trim: true },
    action: { type: String, enum: AUDIT_ACTIONS, required: true, index: true },
    entityType: { type: String, enum: ENTITY_TYPES, required: true, index: true },
    entityId: { type: mongoose.Schema.Types.ObjectId },
    entityLabel: { type: String, trim: true },
    before: { type: mongoose.Schema.Types.Mixed },
    after: { type: mongoose.Schema.Types.Mixed },
    message: { type: String, trim: true, maxlength: 500 },
    ip: { type: String, trim: true },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
module.exports.AUDIT_ACTIONS = AUDIT_ACTIONS;
module.exports.ENTITY_TYPES = ENTITY_TYPES;
