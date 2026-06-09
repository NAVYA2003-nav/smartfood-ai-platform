const mongoose = require('mongoose');

const PURPOSES = ['food_donation', 'ngo_fundraise', 'sponsor_meals', 'monthly_subscription'];
const STATUSES = ['created', 'paid', 'failed', 'refunded'];

const paymentSchema = new mongoose.Schema(
  {
    user:              { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount:            { type: Number, required: true, min: 1 },
    currency:          { type: String, default: 'INR' },
    purpose:           { type: String, enum: PURPOSES, required: true },
    status:            { type: String, enum: STATUSES, default: 'created' },
    razorpayOrderId:   { type: String, sparse: true },
    razorpayPaymentId: { type: String, sparse: true },
    razorpaySignature: { type: String },
    receipt:           { type: String },
    mealsSponsored:    { type: Number, default: 0 },
    description:       { type: String },
    failureReason:     { type: String },
    metadata:          { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

paymentSchema.index({ user: 1, createdAt: -1 });
paymentSchema.index({ status: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
