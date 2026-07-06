const mongoose = require('mongoose');
const { deleteCloudinaryImages } = require('../middleware/upload');

const STATUS_FLOW = [
  'pending',
  'ngo_assigned',
  'volunteer_assigned',
  'picked_up',
  'in_transit',
  'delivered',
];
const TERMINAL_STATUSES = ['delivered', 'cancelled', 'expired'];
const ALL_STATUSES = [...STATUS_FLOW, 'cancelled', 'expired'];

const FOOD_CATEGORIES = ['cooked_meals', 'bakery', 'produce', 'packaged', 'dairy', 'beverages', 'other'];
const FOOD_TYPES = ['veg', 'non_veg', 'vegan', 'mixed'];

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

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ALL_STATUSES, required: true },
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: { type: String, trim: true },
  },
  { _id: false }
);

const donationSchema = new mongoose.Schema(
  {
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    foodName: {
      type: String,
      required: [true, 'Food name is required'],
      trim: true,
      maxlength: [120, 'Food name cannot exceed 120 characters'],
    },
    quantity: {
      value: { type: Number, required: [true, 'Quantity value is required'], min: [0.1, 'Quantity must be greater than 0'] },
      unit: { type: String, enum: ['kg', 'plates', 'packets', 'liters', 'servings'], default: 'servings' },
    },
    estimatedMeals: { type: Number, default: 0, min: 0 },
    category: { type: String, enum: FOOD_CATEGORIES, required: true },
    foodType: { type: String, enum: FOOD_TYPES, required: true },
    description: { type: String, trim: true, maxlength: [1000, 'Description cannot exceed 1000 characters'] },
    notes: { type: String, trim: true, maxlength: [500, 'Notes cannot exceed 500 characters'] },

    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String },
      },
    ],

    expiryTime: {
      type: Date,
      required: [true, 'Expiry time is required'],
      validate: {
        validator: function (val) {
          // Only enforce "must be in the future" on creation
          return this.isNew ? val > Date.now() : true;
        },
        message: 'Expiry time must be in the future',
      },
    },

    pickupLocation: { type: pointSchema, required: true },

    status: {
      type: String,
      enum: ALL_STATUSES,
      default: 'pending',
      index: true,
    },
    statusHistory: [statusHistorySchema],

    assignedNgo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    assignedVolunteer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },

    // AI-computed fields
    priorityScore: { type: Number, default: 0, index: true },
    aiMatchMeta: {
      distanceKm: Number,
      expiryUrgency: Number,
      foodQuantityScore: Number,
      ngoDemandScore: Number,
      volunteerAvailabilityScore: Number,
      computedAt: Date,
    },

    cancelledReason: { type: String, trim: true },
    deliveredAt: { type: Date },

    // QR code verification
    qrCode: {
      token: { type: String, index: { unique: true, sparse: true } },
      dataUrl: String, // base64 PNG data URL for display
      generatedAt: Date,
    },
    qrScanHistory: [
      {
        scannedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        role: { type: String, enum: ['volunteer', 'ngo', 'admin'] },
        scanType: { type: String, enum: ['pickup', 'delivery', 'verify'] },
        timestamp: { type: Date, default: Date.now },
        location: {
          type: { type: String, enum: ['Point'] },
          coordinates: [Number], // [lng, lat]
        },
        note: { type: String, trim: true },
      },
    ],
  },
  { timestamps: true }
);

// Indexes
donationSchema.index({ pickupLocation: '2dsphere' });
donationSchema.index({ status: 1, expiryTime: 1 });
donationSchema.index({ donor: 1, createdAt: -1 });
donationSchema.index({ assignedNgo: 1, status: 1 });

// Track status transitions automatically
donationSchema.pre('save', function pushStatusHistory(next) {
  if (this.isNew || this.isModified('status')) {
    // $locals is a transient (non-persisted) bag — callers that know who's
    // making the change (e.g. an admin override) can set these just before
    // save() to get attribution in the history entry; everyone else is
    // unaffected and behaves exactly as before.
    this.statusHistory.push({
      status: this.status,
      changedAt: new Date(),
      changedBy: this.$locals.statusChangedBy,
      note: this.$locals.statusChangeNote,
    });
    if (this.status === 'delivered' && !this.deliveredAt) {
      this.deliveredAt = new Date();
    }
  }
  next();
});

donationSchema.virtual('isExpired').get(function () {
  return this.expiryTime < new Date() && !TERMINAL_STATUSES.includes(this.status);
});

// Clean up CDN-hosted images whenever a donation document is removed.
donationSchema.pre('deleteOne', { document: true, query: false }, async function cleanupImages(next) {
  await deleteCloudinaryImages(this.images);
  next();
});

donationSchema.post('findOneAndDelete', async function cleanupImages(doc) {
  if (doc) await deleteCloudinaryImages(doc.images);
});

donationSchema.set('toJSON', { virtuals: true });
donationSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Donation', donationSchema);
module.exports.STATUS_FLOW = STATUS_FLOW;
module.exports.ALL_STATUSES = ALL_STATUSES;
module.exports.TERMINAL_STATUSES = TERMINAL_STATUSES;
module.exports.FOOD_CATEGORIES = FOOD_CATEGORIES;
module.exports.FOOD_TYPES = FOOD_TYPES;
