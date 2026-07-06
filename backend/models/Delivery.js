const mongoose = require('mongoose');

const DELIVERY_STATUSES = ['assigned', 'picked_up', 'on_the_way', 'delivered', 'cancelled'];

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }, // [longitude, latitude]
    address: { type: String, trim: true },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    pincode: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const ratingSchema = new mongoose.Schema(
  {
    score: { type: Number, min: 1, max: 5 },
    feedback: { type: String, trim: true, maxlength: 500 },
    ratedAt: { type: Date },
  },
  { _id: false }
);

const deliverySchema = new mongoose.Schema(
  {
    donation: { type: mongoose.Schema.Types.ObjectId, ref: 'Donation', required: true, unique: true, index: true },
    donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    ngo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    volunteer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    pickupLocation: { type: pointSchema, required: true },
    dropoffLocation: { type: pointSchema, required: true },

    status: { type: String, enum: DELIVERY_STATUSES, default: 'assigned', index: true },

    // Live GPS position of the volunteer (updated via Socket.io while delivering)
    liveLocation: {
      type: pointSchema,
      default: undefined,
    },
    lastLocationUpdate: { type: Date },

    // Route optimisation metadata (distance/duration from Maps/route service)
    route: {
      distanceMeters: Number,
      durationSeconds: Number,
      polyline: String,
      trafficFactor: Number,
    },

    timestamps_: {
      assignedAt: { type: Date, default: Date.now },
      acceptedAt: { type: Date },
      pickedUpAt: { type: Date },
      onTheWayAt: { type: Date },
      deliveredAt: { type: Date },
      cancelledAt: { type: Date },
    },

    ngoRatingOfVolunteer: ratingSchema,
    volunteerFeedbackOnNgo: ratingSchema,

    // Phase 2: complete cross-role rating support
    donorRatingOfVolunteer: ratingSchema,
    donorRatingOfNgo: ratingSchema,
    volunteerRatingOfDonor: ratingSchema,
    volunteerRatingOfNgo: ratingSchema,
    ngoRatingOfDonor: ratingSchema,

    cancelReason: { type: String, trim: true },
  },
  { timestamps: true }
);

deliverySchema.index({ pickupLocation: '2dsphere' });
deliverySchema.index({ dropoffLocation: '2dsphere' });
deliverySchema.index({ liveLocation: '2dsphere' });
deliverySchema.index({ volunteer: 1, status: 1 });
deliverySchema.index({ ngo: 1, status: 1 });
deliverySchema.index({ donor: 1 });

deliverySchema.pre('save', function stampStatusTimes(next) {
  if (this.isModified('status')) {
    const now = new Date();
    switch (this.status) {
      case 'picked_up':
        this.timestamps_.pickedUpAt = this.timestamps_.pickedUpAt || now;
        break;
      case 'on_the_way':
        this.timestamps_.onTheWayAt = this.timestamps_.onTheWayAt || now;
        break;
      case 'delivered':
        this.timestamps_.deliveredAt = this.timestamps_.deliveredAt || now;
        break;
      case 'cancelled':
        this.timestamps_.cancelledAt = this.timestamps_.cancelledAt || now;
        break;
      default:
        break;
    }
  }
  next();
});

module.exports = mongoose.model('Delivery', deliverySchema);
module.exports.DELIVERY_STATUSES = DELIVERY_STATUSES;
