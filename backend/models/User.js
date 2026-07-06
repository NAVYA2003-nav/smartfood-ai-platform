const crypto = require('crypto');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ROLES = ['donor', 'ngo', 'volunteer', 'admin'];
const DONOR_TYPES = ['restaurant', 'hotel', 'catering', 'individual', 'other'];
const APPROVAL_STATUSES = ['not_required', 'pending', 'approved', 'rejected'];

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: {
      type: [Number], // [longitude, latitude]
      default: [0, 0],
      validate: {
        validator: (val) => Array.isArray(val) && val.length === 2,
        message: 'Coordinates must be an array of [longitude, latitude]',
      },
    },
    address: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    pincode: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      match: [/^\+?[0-9]{7,15}$/, 'Please provide a valid phone number'],
    },
    avatar: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    role: {
      type: String,
      enum: { values: ROLES, message: '{VALUE} is not a supported role' },
      required: [true, 'Role is required'],
      default: 'donor',
    },

    // Geo location (GeoJSON Point) — used for $geoNear / 2dsphere proximity queries
    location: { type: pointSchema, default: () => ({}) },

    // --- Donor-specific profile ---
    donorProfile: {
      organizationName: { type: String, trim: true },
      donorType: { type: String, enum: DONOR_TYPES },
      totalDonations: { type: Number, default: 0 },
      mealsSaved: { type: Number, default: 0 },
      impactScore: { type: Number, default: 0 },
    },

    // --- NGO-specific profile ---
    ngoProfile: {
      organizationName: { type: String, trim: true },
      registrationNumber: { type: String, trim: true },
      capacity: { type: Number, default: 0 }, // meals/day they can handle
      beneficiariesServed: { type: Number, default: 0 },
      foodReceived: { type: Number, default: 0 },
      mealsDistributed: { type: Number, default: 0 },
      rating: { type: Number, default: 0, min: 0, max: 5 },
      isVerified: { type: Boolean, default: false }, // admin-verified organisation credentials
    },

    // --- Volunteer-specific profile ---
    volunteerProfile: {
      vehicleType: { type: String, enum: ['bike', 'car', 'van', 'on_foot', 'other'], default: 'bike' },
      isAvailable: { type: Boolean, default: true },
      // Finer-grained presence than isAvailable's boolean — surfaced in the
      // admin status dropdown; kept in sync with isAvailable (available <=> true,
      // busy/offline <=> false) so existing matching queries against isAvailable
      // are unaffected.
      availabilityStatus: { type: String, enum: ['available', 'busy', 'offline'], default: 'available' },
      completedDeliveries: { type: Number, default: 0 },
      rating: { type: Number, default: 0, min: 0, max: 5 },
      score: { type: Number, default: 0 },
      rewardsPoints: { type: Number, default: 0 },
    },

    // NGOs & volunteers go through admin approval; donors/admins do not
    approvalStatus: {
      type: String,
      enum: APPROVAL_STATUSES,
      default: function () {
        return this.role === 'ngo' ? 'pending' : 'not_required';
      },
    },
    approvalNote: { type: String, trim: true },

    isActive: { type: Boolean, default: true },
    isSuspended: { type: Boolean, default: false },
    suspensionReason: { type: String, trim: true },
    // Harder, more permanent than isSuspended — set only via the admin status
    // control's "blocked" option.
    isBlocked: { type: Boolean, default: false },
    blockedReason: { type: String, trim: true },

    isEmailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String, select: false },
    emailVerificationExpire: { type: Date, select: false },

    passwordResetToken: { type: String, select: false },
    passwordResetExpire: { type: Date, select: false },

    // Hash of the currently-valid refresh token (rotated on each refresh)
    refreshTokenHash: { type: String, select: false },

    lastLoginAt: { type: Date },

    // Updated every time the user's GPS position is reported (30 s cadence from LocationTracker)
    lastSeen: { type: Date },

    // Push notification tokens — one per device/browser
    pushTokens: [
      {
        token: { type: String, required: true },
        platform: { type: String, enum: ['expo', 'web', 'fcm'], default: 'expo' },
        addedAt: { type: Date, default: Date.now },
      },
    ],

    // Donor-saved NGOs for quick access from the dashboard
    favoriteNgos: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

// Indexes (email already indexed via `unique: true` on the field definition)
userSchema.index({ role: 1 });
userSchema.index({ approvalStatus: 1 });
userSchema.index({ role: 1, approvalStatus: 1 });
userSchema.index({ location: '2dsphere' });

// Hash password before saving (only when modified)
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Instance method — compare plaintext password with stored hash
userSchema.methods.matchPassword = async function matchPassword(enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

// Instance method — generate & store a hashed email verification token, return the raw token
userSchema.methods.generateEmailVerificationToken = function generateEmailVerificationToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  this.emailVerificationToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  this.emailVerificationExpire = Date.now() + 24 * 60 * 60 * 1000; // 24h
  return rawToken;
};

// Instance method — generate & store a hashed password reset token, return the raw token
userSchema.methods.generatePasswordResetToken = function generatePasswordResetToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  this.passwordResetToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  this.passwordResetExpire = Date.now() + 60 * 60 * 1000; // 1h
  return rawToken;
};

// Strip sensitive fields whenever a user document is serialized
userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.refreshTokenHash;
    delete ret.emailVerificationToken;
    delete ret.emailVerificationExpire;
    delete ret.passwordResetToken;
    delete ret.passwordResetExpire;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
module.exports.ROLES = ROLES;
module.exports.DONOR_TYPES = DONOR_TYPES;
module.exports.APPROVAL_STATUSES = APPROVAL_STATUSES;
