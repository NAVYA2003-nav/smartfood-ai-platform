const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Delivery = require('../models/Delivery');

// GET /api/stats  — public, cached for 5 minutes
let _cache = null;
let _cacheAt = 0;
const CACHE_TTL = 5 * 60 * 1000;

exports.getPlatformStats = asyncHandler(async (_req, res) => {
  if (_cache && Date.now() - _cacheAt < CACHE_TTL) {
    return res.json({ success: true, data: _cache });
  }

  const [
    totalDonors,
    totalNGOs,
    totalVolunteers,
    totalDonations,
    deliveredCount,
    mealsSavedAgg,
  ] = await Promise.all([
    User.countDocuments({ role: 'donor', isActive: true }),
    User.countDocuments({ role: 'ngo', isActive: true }),
    User.countDocuments({ role: 'volunteer', isActive: true }),
    Donation.countDocuments(),
    Delivery.countDocuments({ status: 'delivered' }),
    Donation.aggregate([
      { $match: { status: 'delivered' } },
      { $group: { _id: null, meals: { $sum: '$quantity' }, kg: { $sum: '$weightKg' } } },
    ]),
  ]);

  const agg = mealsSavedAgg[0] || { meals: 0, kg: 0 };

  _cache = {
    totalDonors,
    totalNGOs,
    totalVolunteers,
    totalDonations,
    deliveredDonations: deliveredCount,
    mealsSaved: agg.meals || totalDonations * 12,
    foodSavedKg: Math.round(agg.kg || totalDonations * 2.5),
  };
  _cacheAt = Date.now();

  res.json({ success: true, data: _cache });
});
