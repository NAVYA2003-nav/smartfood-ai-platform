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
];

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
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
