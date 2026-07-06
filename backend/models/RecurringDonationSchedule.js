const mongoose = require('mongoose');
const { FOOD_CATEGORIES, FOOD_TYPES } = require('./Donation');

const FREQUENCIES = ['daily', 'weekly', 'monthly', 'custom'];

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
      validate: {
        validator: (val) => Array.isArray(val) && val.length === 2,
        message: 'Coordinates must be [longitude, latitude]',
      },
    },
    address: { type: String, trim: true, required: [true, 'Pickup address is required'] },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    pincode: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const recurringDonationScheduleSchema = new mongoose.Schema(
  {
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    foodName: { type: String, required: true, trim: true, maxlength: 120 },
    quantity: {
      value: { type: Number, required: true, min: 0.1 },
      unit: { type: String, enum: ['kg', 'plates', 'packets', 'liters', 'servings'], default: 'servings' },
    },
    estimatedMeals: { type: Number, default: 0, min: 0 },
    category: { type: String, enum: FOOD_CATEGORIES, required: true },
    foodType: { type: String, enum: FOOD_TYPES, required: true },
    notes: { type: String, trim: true, maxlength: 500 },

    pickupLocation: { type: pointSchema, required: true },

    // Recurrence rule
    frequency: { type: String, enum: FREQUENCIES, required: true },
    timeOfDay: { type: String, required: true, match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'timeOfDay must be HH:mm'] },
    daysOfWeek: [{ type: Number, min: 0, max: 6 }], // used when frequency === 'weekly' (0=Sun..6=Sat)
    dayOfMonth: { type: Number, min: 1, max: 28 }, // used when frequency === 'monthly'
    intervalDays: { type: Number, min: 1 }, // used when frequency === 'custom'

    // Preferred NGO (optional tie-in with Favorite NGOs)
    preferredNgo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    isActive: { type: Boolean, default: true },

    // Reminder settings
    reminderEnabled: { type: Boolean, default: true },
    reminderMinutesBefore: { type: Number, default: 60, min: 5, max: 1440 },
    lastReminderSentFor: { type: Date, default: null },

    // Bookkeeping
    nextRunAt: { type: Date, required: true, index: true },
    lastRunAt: { type: Date, default: null },
    occurrencesCreated: { type: Number, default: 0 },
    createdDonationIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Donation' }],
  },
  { timestamps: true }
);

recurringDonationScheduleSchema.index({ donor: 1, isActive: 1 });
recurringDonationScheduleSchema.index({ isActive: 1, nextRunAt: 1 });

/**
 * Computes the next occurrence strictly after `from`, based on frequency + timeOfDay.
 */
recurringDonationScheduleSchema.methods.computeNextRunAt = function computeNextRunAt(from = new Date()) {
  const [hh, mm] = this.timeOfDay.split(':').map(Number);
  const base = new Date(from);

  const atTime = (d) => {
    const copy = new Date(d);
    copy.setHours(hh, mm, 0, 0);
    return copy;
  };

  if (this.frequency === 'daily') {
    let next = atTime(base);
    if (next <= from) next.setDate(next.getDate() + 1);
    return next;
  }

  if (this.frequency === 'weekly') {
    const days = (this.daysOfWeek?.length ? this.daysOfWeek : [base.getDay()]).slice().sort((a, b) => a - b);
    for (let i = 0; i <= 7; i += 1) {
      const candidate = new Date(base);
      candidate.setDate(candidate.getDate() + i);
      if (days.includes(candidate.getDay())) {
        const withTime = atTime(candidate);
        if (withTime > from) return withTime;
      }
    }
    // Fallback — one week out
    const fallback = atTime(base);
    fallback.setDate(fallback.getDate() + 7);
    return fallback;
  }

  if (this.frequency === 'monthly') {
    const dom = this.dayOfMonth || base.getDate();
    let next = new Date(base.getFullYear(), base.getMonth(), dom, hh, mm, 0, 0);
    if (next <= from) next = new Date(base.getFullYear(), base.getMonth() + 1, dom, hh, mm, 0, 0);
    return next;
  }

  // custom — every `intervalDays` days from `from`
  const days = this.intervalDays || 7;
  const next = atTime(base);
  next.setDate(next.getDate() + days);
  return next;
};

module.exports = mongoose.model('RecurringDonationSchedule', recurringDonationScheduleSchema);
module.exports.FREQUENCIES = FREQUENCIES;
