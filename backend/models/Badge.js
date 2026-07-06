const mongoose = require('mongoose');

const BADGE_CATEGORIES = ['donor', 'volunteer', 'ngo'];
const BADGE_TIERS = ['bronze', 'silver', 'gold', 'platinum', 'diamond'];

const TIER_COLORS = {
  bronze: '#CD7F32',
  silver: '#C0C0C0',
  gold: '#FFD700',
  platinum: '#E5E4E2',
  diamond: '#B9F2FF',
};

const badgeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    category: { type: String, enum: BADGE_CATEGORIES, required: true, index: true },
    tier: { type: String, enum: BADGE_TIERS, required: true, index: true },
    icon: { type: String, default: '🏅' },
    color: { type: String, default: '#CD7F32' },
    xpRequired: { type: Number, default: 0 },
    // Human-readable description of the earning criteria
    criteria: { type: String, required: true, trim: true, maxlength: 500 },
    // Threshold value used by checkAndAwardBadges (e.g. number of donations)
    threshold: { type: Number, default: 1 },
    // Which stat field to compare against (donations, deliveries, meals, etc.)
    statField: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

badgeSchema.index({ category: 1, tier: 1 });

module.exports = mongoose.model('Badge', badgeSchema);
module.exports.BADGE_CATEGORIES = BADGE_CATEGORIES;
module.exports.BADGE_TIERS = BADGE_TIERS;
module.exports.TIER_COLORS = TIER_COLORS;
