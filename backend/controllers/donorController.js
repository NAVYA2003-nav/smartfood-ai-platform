// Mount in app.js: app.use('/api/donor', donorRoutes)
const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const { ApiError } = require('../middleware/errorHandler');
const { haversineDistanceKm } = require('../services/recommendationService');

const DEFAULT_RADIUS_KM = 25;
const NGO_SUMMARY_FIELDS = 'name email avatar location ngoProfile approvalStatus favoriteNgos';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// 0km -> 100, fades to 0 by ~40km (same shape used for donation matching)
const scoreDistance = (distanceKm) => clamp(100 - distanceKm * 2.5, 0, 100);
// A verified, highly-rated NGO with spare capacity is a better donor match
const scoreRating = (rating) => clamp(((rating || 0) / 5) * 100, 0, 100);
const scoreCapacity = (capacity, mealsDistributed) => {
  if (!capacity || capacity <= 0) return 50;
  const headroom = 1 - Math.min(1, (mealsDistributed || 0) / (capacity * 30));
  return clamp(Math.round(headroom * 100), 0, 100);
};

const WEIGHTS = { distance: 0.5, rating: 0.3, capacity: 0.2 };

// @desc   Nearby NGOs for the donor, ranked by distance + an AI recommendation score
// @route  GET /api/donor/nearby-ngos?lat=&lng=&radiusKm=
const getNearbyNgos = asyncHandler(async (req, res) => {
  let { lat, lng, radiusKm } = req.query;

  if (lat == null || lng == null) {
    // Fall back to the donor's own saved location
    const me = await User.findById(req.user._id).select('location');
    if (!me?.location?.coordinates || (me.location.coordinates[0] === 0 && me.location.coordinates[1] === 0)) {
      throw new ApiError(400, 'Provide lat/lng, or set your profile location first');
    }
    [lng, lat] = me.location.coordinates;
  }

  lat = Number(lat);
  lng = Number(lng);
  const radiusMeters = (Number(radiusKm) || DEFAULT_RADIUS_KM) * 1000;

  const ngos = await User.find({
    role: 'ngo',
    approvalStatus: 'approved',
    location: { $near: { $geometry: { type: 'Point', coordinates: [lng, lat] }, $maxDistance: radiusMeters } },
  }).select(NGO_SUMMARY_FIELDS);

  const favoriteIds = new Set(
    (await User.findById(req.user._id).select('favoriteNgos').lean()).favoriteNgos?.map(String) || []
  );

  const ranked = ngos
    .map((ngo) => {
      const distanceKm = Math.round(haversineDistanceKm(lat, lng, ngo.location.coordinates[1], ngo.location.coordinates[0]) * 10) / 10;
      const distanceScore = scoreDistance(distanceKm);
      const ratingScore = scoreRating(ngo.ngoProfile?.rating);
      const capacityScore = scoreCapacity(ngo.ngoProfile?.capacity, ngo.ngoProfile?.mealsDistributed);
      const recommendationScore = Math.round(
        distanceScore * WEIGHTS.distance + ratingScore * WEIGHTS.rating + capacityScore * WEIGHTS.capacity
      );

      return {
        _id: ngo._id,
        name: ngo.name,
        avatar: ngo.avatar,
        organizationName: ngo.ngoProfile?.organizationName,
        rating: ngo.ngoProfile?.rating || 0,
        capacity: ngo.ngoProfile?.capacity || 0,
        address: ngo.location?.address,
        city: ngo.location?.city,
        distanceKm,
        recommendationScore,
        isFavorite: favoriteIds.has(String(ngo._id)),
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);

  res.json({ success: true, message: 'Nearby NGOs fetched successfully', data: { ngos: ranked } });
});

module.exports = { getNearbyNgos };
