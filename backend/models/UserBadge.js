const mongoose = require('mongoose');

const userBadgeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    badge: { type: mongoose.Schema.Types.ObjectId, ref: 'Badge', required: true },
    earnedAt: { type: Date, default: Date.now },
    // Context describing what specific action triggered the award
    context: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: false }
);

// Prevent duplicate badge awards for the same user
userBadgeSchema.index({ user: 1, badge: 1 }, { unique: true });
// Fast lookup of all badges a user has earned
userBadgeSchema.index({ user: 1, earnedAt: -1 });

module.exports = mongoose.model('UserBadge', userBadgeSchema);
