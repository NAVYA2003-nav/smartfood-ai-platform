const mongoose = require('mongoose');

const NOTIFICATION_TYPES = [
  'new_donation',
  'ngo_acceptance',
  'volunteer_assignment',
  'status_update',
  'delivery_completed',
  'emergency_alert',
  'account_approval',
  'system',
  // Phase 2 types
  'certificate_ready',
  'reward_earned',
  'qr_scanned',
  // Donor feature types
  'donation_reminder',
  'recurring_donation_created',
];

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    // templateKey + data let the frontend re-render this notification's text in the
    // viewer's current UI language via i18next at render time. title/message above
    // stay as the English fallback (used for push/email, and for older records
    // created before this field existed).
    templateKey: { type: String },
    data: { type: mongoose.Schema.Types.Mixed },
    relatedDonation: { type: mongoose.Schema.Types.ObjectId, ref: 'Donation' },
    relatedDelivery: { type: mongoose.Schema.Types.ObjectId, ref: 'Delivery' },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date },
    priority: { type: String, enum: ['low', 'normal', 'high', 'urgent'], default: 'normal' },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
module.exports.NOTIFICATION_TYPES = NOTIFICATION_TYPES;
