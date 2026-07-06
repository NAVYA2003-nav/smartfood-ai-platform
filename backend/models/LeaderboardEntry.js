const mongoose = require('mongoose');

const leaderboardEntrySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['donor', 'volunteer', 'ngo'], required: true },
    period: { type: String, enum: ['weekly', 'monthly', 'all-time'], required: true },
    score: { type: Number, default: 0 },
    rank: { type: Number, default: 0 },
    metrics: {
      donations: { type: Number, default: 0 },
      deliveries: { type: Number, default: 0 },
      meals: { type: Number, default: 0 },
      rating: { type: Number, default: 0 },
      onTimeRate: { type: Number, default: 0 }, // percentage 0-100
    },
  },
  { timestamps: true }
);

leaderboardEntrySchema.index({ role: 1, period: 1, score: -1 });
leaderboardEntrySchema.index({ user: 1, period: 1, role: 1 }, { unique: true });

module.exports = mongoose.model('LeaderboardEntry', leaderboardEntrySchema);
