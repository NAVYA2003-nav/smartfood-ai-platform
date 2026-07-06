const asyncHandler = require('express-async-handler');

const Donation = require('../models/Donation');
const User = require('../models/User');
const Delivery = require('../models/Delivery');
const Notification = require('../models/Notification');
const { ApiError } = require('../middleware/errorHandler');
const { computeMatchScore, haversineDistanceKm } = require('../services/recommendationService');
const nearbyDonationAlerts = require('../services/nearbyDonationAlerts');

const { STATUS_FLOW, TERMINAL_STATUSES, FOOD_CATEGORIES } = Donation;

const PAGE_SIZE = 10;
const EARTH_RADIUS_KM = 6378.1; // matches MongoDB's spherical-distance reference radius
const NEARBY_VOLUNTEER_RADIUS_KM = 15;
const RECOMMENDATION_CANDIDATE_POOL = 30;
const DEMAND_GAP_THRESHOLD_KM = 15;

// Radius (in radians) for $geoWithin/$centerSphere — the right tool for a plain
// "how many documents fall within this radius" count. $near/$nearSphere return
// a distance-sorted cursor and MongoDB refuses to run them through the
// aggregation framework (which is what countDocuments uses internally) unless
// wrapped in $geoNear; $geoWithin has no such restriction and needs no sort.
const kmToRadians = (km) => km / EARTH_RADIUS_KM;

// Starts the "new donation nearby" poller once, when the NGO module is first
// loaded (i.e. when ngoRoutes is mounted at server startup).
nearbyDonationAlerts.start();

const hasRealLocation = (point) =>
  Array.isArray(point?.coordinates) && point.coordinates.length === 2 && point.coordinates.some((c) => c !== 0);

const requireNgoLocation = (ngo) => {
  if (!hasRealLocation(ngo.location)) {
    throw new ApiError(400, 'Set your NGO location in your profile to use location-based matching');
  }
};

const donorSummary = {
  _id: 1,
  name: 1,
  phone: 1,
  email: 1,
  'donorProfile.organizationName': 1,
};

const donationCardProjection = {
  foodName: 1,
  quantity: 1,
  estimatedMeals: 1,
  category: 1,
  foodType: 1,
  description: 1,
  images: 1,
  expiryTime: 1,
  pickupLocation: 1,
  status: 1,
  distanceMeters: 1,
  createdAt: 1,
  donor: 1,
};

// Counts NGO-relative signals ONCE per request and reuses them across every
// donation candidate — avoids an N+1 query storm when scoring/ranking lists.
const getNgoContext = async (ngo) => {
  const [activeAssignments, nearbyVolunteerCount] = await Promise.all([
    Donation.countDocuments({ assignedNgo: ngo._id, status: { $nin: TERMINAL_STATUSES } }),
    User.countDocuments({
      role: 'volunteer',
      approvalStatus: 'approved',
      'volunteerProfile.isAvailable': true,
      location: { $geoWithin: { $centerSphere: [ngo.location.coordinates, kmToRadians(NEARBY_VOLUNTEER_RADIUS_KM)] } },
    }),
  ]);
  return { activeAssignments, nearbyVolunteerCount };
};

const scoreDonation = (donation, ngo, context) => computeMatchScore({ donation, ngo, ...context });

const toCardPayload = (donation, score, geoDistanceKm) => ({
  _id: donation._id,
  foodName: donation.foodName,
  quantity: donation.quantity,
  estimatedMeals: donation.estimatedMeals,
  category: donation.category,
  foodType: donation.foodType,
  description: donation.description,
  images: donation.images,
  expiryTime: donation.expiryTime,
  pickupLocation: donation.pickupLocation,
  status: donation.status,
  createdAt: donation.createdAt,
  donor: donation.donor,
  distanceKm: geoDistanceKm ?? score.distanceKm,
  priorityScore: score.priorityScore,
  expiryRisk: score.expiryRisk,
  expiresIn: score.expiresIn,
  reason: score.reason,
  aiMatchMeta: {
    distanceKm: score.distanceKm,
    expiryUrgency: score.expiryUrgency,
    foodQuantityScore: score.foodQuantityScore,
    ngoDemandScore: score.ngoDemandScore,
    volunteerAvailabilityScore: score.volunteerAvailabilityScore,
  },
});

const fetchScoredCandidates = async (ngo, { maxDistanceKm = 50, limit = RECOMMENDATION_CANDIDATE_POOL } = {}) => {
  const context = await getNgoContext(ngo);

  const candidates = await Donation.aggregate([
    {
      $geoNear: {
        near: ngo.location,
        distanceField: 'distanceMeters',
        spherical: true,
        maxDistance: maxDistanceKm * 1000,
        query: { status: 'pending', assignedNgo: null },
      },
    },
    { $limit: limit },
    { $lookup: { from: 'users', localField: 'donor', foreignField: '_id', as: 'donor' } },
    { $unwind: '$donor' },
    { $project: { ...donationCardProjection, donor: donorSummary } },
  ]);

  return candidates.map((donation) => ({
    donation,
    score: scoreDonation(donation, ngo, context),
    geoDistanceKm: Math.round((donation.distanceMeters / 1000) * 10) / 10,
  }));
};

const buildRecommendations = async (ngo, { limit = 6 } = {}) => {
  if (!hasRealLocation(ngo.location)) return [];

  const scored = await fetchScoredCandidates(ngo, { limit: RECOMMENDATION_CANDIDATE_POOL });
  scored.sort((a, b) => b.score.priorityScore - a.score.priorityScore);

  return scored.slice(0, limit).map(({ donation, score, geoDistanceKm }) => ({
    donation: {
      _id: donation._id,
      foodName: donation.foodName,
      quantity: donation.quantity,
      estimatedMeals: donation.estimatedMeals,
      category: donation.category,
      foodType: donation.foodType,
      images: donation.images,
      expiryTime: donation.expiryTime,
      pickupLocation: donation.pickupLocation,
      donor: donation.donor,
    },
    bestMatch: donation.foodName,
    distanceKm: geoDistanceKm,
    reason: score.reason,
    expiryRisk: score.expiryRisk,
    expiresIn: score.expiresIn,
    estimatedMeals: donation.estimatedMeals,
    priorityScore: score.priorityScore,
  }));
};

// @desc   NGO dashboard summary — profile stats, request counts, AI recommendations
// @route  GET /api/ngo/dashboard
const getDashboard = asyncHandler(async (req, res) => {
  const ngo = req.user;

  const [activeRequests, totalAccepted, delivered, recommendations] = await Promise.all([
    Donation.countDocuments({ assignedNgo: ngo._id, status: { $nin: TERMINAL_STATUSES } }),
    Donation.countDocuments({ assignedNgo: ngo._id }),
    Donation.countDocuments({ assignedNgo: ngo._id, status: 'delivered' }),
    buildRecommendations(ngo, { limit: 3 }),
  ]);

  res.json({
    success: true,
    message: 'NGO dashboard fetched successfully',
    data: {
      profile: {
        organizationName: ngo.ngoProfile?.organizationName,
        capacity: ngo.ngoProfile?.capacity || 0,
        beneficiariesServed: ngo.ngoProfile?.beneficiariesServed || 0,
        foodReceived: ngo.ngoProfile?.foodReceived || 0,
        mealsDistributed: ngo.ngoProfile?.mealsDistributed || 0,
        rating: ngo.ngoProfile?.rating || 0,
        hasLocation: hasRealLocation(ngo.location),
      },
      stats: { activeRequests, totalAccepted, delivered },
      recommendations,
    },
  });
});

// @desc   Real, geo-matched list of pending donations near this NGO (MongoDB $geoNear)
// @route  GET /api/ngo/available-food
const getAvailableFood = asyncHandler(async (req, res) => {
  const ngo = req.user;
  requireNgoLocation(ngo);

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || PAGE_SIZE);
  const maxDistanceKm = Math.min(200, Number(req.query.maxDistance) || 50);

  const geoQuery = { status: 'pending', assignedNgo: null };
  if (req.query.category) geoQuery.category = req.query.category;
  if (req.query.foodType) geoQuery.foodType = req.query.foodType;

  const geoNearStage = {
    $geoNear: {
      near: ngo.location,
      distanceField: 'distanceMeters',
      spherical: true,
      maxDistance: maxDistanceKm * 1000,
      query: geoQuery,
    },
  };

  const [context, donations, countResult] = await Promise.all([
    getNgoContext(ngo),
    Donation.aggregate([
      geoNearStage,
      { $skip: (page - 1) * limit },
      { $limit: limit },
      { $lookup: { from: 'users', localField: 'donor', foreignField: '_id', as: 'donor' } },
      { $unwind: '$donor' },
      { $project: { ...donationCardProjection, donor: donorSummary } },
    ]),
    Donation.aggregate([geoNearStage, { $count: 'total' }]),
  ]);

  const total = countResult[0]?.total || 0;

  const items = donations.map((donation) => {
    const score = scoreDonation(donation, ngo, context);
    const geoDistanceKm = Math.round((donation.distanceMeters / 1000) * 10) / 10;
    return toCardPayload(donation, score, geoDistanceKm);
  });

  res.json({
    success: true,
    message: 'Available food fetched successfully',
    data: {
      donations: items,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    },
  });
});

// @desc   "Recommended For Your NGO" — top AI-ranked donation matches
// @route  GET /api/ngo/recommendations
const getRecommendations = asyncHandler(async (req, res) => {
  const ngo = req.user;
  requireNgoLocation(ngo);

  const limit = Math.min(20, Number(req.query.limit) || 6);
  const recommendations = await buildRecommendations(ngo, { limit });

  res.json({ success: true, message: 'Recommendations fetched successfully', data: { recommendations } });
});

// @desc   Accept a pending donation — persists the AI match score at the moment of match
// @route  POST /api/ngo/donations/:id/accept
const acceptDonation = asyncHandler(async (req, res) => {
  const ngo = req.user;
  requireNgoLocation(ngo);

  const donation = await Donation.findById(req.params.id);
  if (!donation) throw new ApiError(404, 'Donation not found');
  if (donation.status !== 'pending' || donation.assignedNgo) {
    throw new ApiError(400, 'This donation is no longer available — it may have already been accepted');
  }

  const context = await getNgoContext(ngo);
  const score = scoreDonation(donation, ngo, context);

  donation.assignedNgo = ngo._id;
  donation.status = 'ngo_assigned';
  donation.priorityScore = score.priorityScore;
  donation.aiMatchMeta = {
    distanceKm: score.distanceKm,
    expiryUrgency: score.expiryUrgency,
    foodQuantityScore: score.foodQuantityScore,
    ngoDemandScore: score.ngoDemandScore,
    volunteerAvailabilityScore: score.volunteerAvailabilityScore,
    computedAt: new Date(),
  };
  await donation.save();

  const ngoLabel = ngo.ngoProfile?.organizationName || ngo.name;

  await Notification.create({
    recipient: donation.donor,
    type: 'ngo_acceptance',
    title: 'Your donation was accepted!',
    message: `${ngoLabel} has accepted your donation "${donation.foodName}" and will arrange pickup soon.`,
    templateKey: 'donationAccepted',
    data: { ngoName: ngoLabel, foodName: donation.foodName },
    relatedDonation: donation._id,
    priority: 'high',
  });

  const io = req.app.get('io');
  if (io) {
    io.to(String(donation.donor)).emit('donation:accepted', {
      donationId: donation._id,
      foodName: donation.foodName,
      ngo: { id: ngo._id, name: ngoLabel },
    });
  }

  res.json({ success: true, message: 'Donation accepted — it now appears in your requests', data: { donation } });
});

// @desc   List donations this NGO has accepted (its "requests"), with status / category / search filters
// @route  GET /api/ngo/requests
const getRequests = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || PAGE_SIZE);

  const filter = { assignedNgo: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.category && FOOD_CATEGORIES.includes(req.query.category)) filter.category = req.query.category;
  if (req.query.search) {
    filter.foodName = { $regex: req.query.search.trim(), $options: 'i' };
  }

  const [requests, total] = await Promise.all([
    Donation.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('donor', 'name phone email donorProfile.organizationName')
      .populate('assignedVolunteer', 'name phone volunteerProfile.vehicleType volunteerProfile.rating'),
    Donation.countDocuments(filter),
  ]);

  res.json({
    success: true,
    message: 'Requests fetched successfully',
    data: {
      requests,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    },
  });
});

// @desc   Full request detail — status flow, audit trail (statusHistory), delivery info
// @route  GET /api/ngo/requests/:id
const getRequestById = asyncHandler(async (req, res) => {
  const donation = await Donation.findOne({ _id: req.params.id, assignedNgo: req.user._id })
    .populate('donor', 'name phone email donorProfile.organizationName location')
    .populate('assignedVolunteer', 'name phone avatar volunteerProfile');
  if (!donation) throw new ApiError(404, 'Request not found');

  const delivery = await Delivery.findOne({ donation: donation._id }).populate(
    'volunteer',
    'name phone avatar volunteerProfile'
  );

  res.json({
    success: true,
    message: 'Request fetched successfully',
    data: { donation, delivery, statusFlow: STATUS_FLOW, auditTrail: donation.statusHistory },
  });
});

// @desc   Find approved, nearby volunteers (real distance, rating, current workload)
// @route  GET /api/ngo/volunteers
const getNearbyVolunteers = asyncHandler(async (req, res) => {
  const ngo = req.user;
  let point = ngo.location;

  if (req.query.donationId) {
    const donation = await Donation.findOne({ _id: req.query.donationId, assignedNgo: ngo._id }).select(
      'pickupLocation'
    );
    if (!donation) throw new ApiError(404, 'Request not found among your accepted donations');
    point = donation.pickupLocation;
  } else {
    requireNgoLocation(ngo);
  }

  const radiusKm = Math.min(100, Number(req.query.radius) || 25);

  const volunteers = await User.aggregate([
    {
      $geoNear: {
        near: point,
        distanceField: 'distanceMeters',
        spherical: true,
        maxDistance: radiusKm * 1000,
        query: { role: 'volunteer', approvalStatus: 'approved' },
      },
    },
    { $limit: 30 },
    {
      $project: {
        name: 1,
        phone: 1,
        avatar: 1,
        distanceMeters: 1,
        volunteerProfile: 1,
      },
    },
  ]);

  const ids = volunteers.map((v) => v._id);
  const workloads = await Delivery.aggregate([
    { $match: { volunteer: { $in: ids }, status: { $nin: ['delivered', 'cancelled'] } } },
    { $group: { _id: '$volunteer', count: { $sum: 1 } } },
  ]);
  const workloadMap = new Map(workloads.map((w) => [String(w._id), w.count]));

  const result = volunteers.map((v) => ({
    _id: v._id,
    name: v.name,
    phone: v.phone,
    avatar: v.avatar,
    vehicleType: v.volunteerProfile?.vehicleType,
    isAvailable: v.volunteerProfile?.isAvailable,
    rating: v.volunteerProfile?.rating || 0,
    completedDeliveries: v.volunteerProfile?.completedDeliveries || 0,
    distanceKm: Math.round((v.distanceMeters / 1000) * 10) / 10,
    currentWorkload: workloadMap.get(String(v._id)) || 0,
  }));

  res.json({ success: true, message: 'Nearby volunteers fetched successfully', data: { volunteers: result } });
});

// @desc   Assign a volunteer to an accepted request — creates the Delivery + audit entries
// @route  POST /api/ngo/requests/:id/assign-volunteer
const assignVolunteer = asyncHandler(async (req, res) => {
  const ngo = req.user;
  const { volunteerId } = req.body;

  const donation = await Donation.findOne({ _id: req.params.id, assignedNgo: ngo._id });
  if (!donation) throw new ApiError(404, 'Request not found');
  if (donation.status !== 'ngo_assigned') {
    throw new ApiError(400, `Cannot assign a volunteer while this request is '${donation.status}'`);
  }

  const volunteer = await User.findOne({ _id: volunteerId, role: 'volunteer', approvalStatus: 'approved' });
  if (!volunteer) throw new ApiError(404, 'Volunteer not found or not yet approved');

  const existingDelivery = await Delivery.findOne({ donation: donation._id });
  if (existingDelivery) throw new ApiError(400, 'A volunteer has already been assigned to this donation');

  const delivery = await Delivery.create({
    donation: donation._id,
    donor: donation.donor,
    ngo: ngo._id,
    volunteer: volunteer._id,
    pickupLocation: donation.pickupLocation,
    dropoffLocation: ngo.location,
    status: 'assigned',
  });

  donation.assignedVolunteer = volunteer._id;
  donation.status = 'volunteer_assigned';
  await donation.save();

  const ngoLabel = ngo.ngoProfile?.organizationName || ngo.name;

  await Notification.insertMany([
    {
      recipient: volunteer._id,
      type: 'volunteer_assignment',
      title: 'New delivery assignment',
      message: `${ngoLabel} assigned you to pick up "${donation.foodName}" (~${donation.estimatedMeals} meals).`,
      relatedDonation: donation._id,
      relatedDelivery: delivery._id,
      priority: 'high',
    },
    {
      recipient: donation.donor,
      type: 'status_update',
      title: 'A volunteer is on the way',
      message: `${volunteer.name} will be picking up "${donation.foodName}" on behalf of ${ngoLabel}.`,
      relatedDonation: donation._id,
      relatedDelivery: delivery._id,
      priority: 'normal',
    },
  ]);

  const io = req.app.get('io');
  if (io) {
    io.to(String(volunteer._id)).emit('delivery:assigned', {
      deliveryId: delivery._id,
      donationId: donation._id,
      foodName: donation.foodName,
      ngo: { id: ngo._id, name: ngoLabel },
    });
    io.to(String(donation.donor)).emit('donation:status', {
      donationId: donation._id,
      status: donation.status,
    });
  }

  res.json({ success: true, message: 'Volunteer assigned successfully', data: { donation, delivery } });
});

// @desc   Analytics for charts — monthly food received, meals distributed, categories, delivery success rate
// @route  GET /api/ngo/analytics
const getAnalytics = asyncHandler(async (req, res) => {
  const ngoId = req.user._id;

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [monthlyReceived, monthlyDistributed, byCategory, deliveryStatusCounts] = await Promise.all([
    Donation.aggregate([
      { $match: { assignedNgo: ngoId, createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          donationsReceived: { $sum: 1 },
          mealsReceived: { $sum: '$estimatedMeals' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $project: { _id: 0, year: '$_id.year', month: '$_id.month', donationsReceived: 1, mealsReceived: 1 } },
    ]),
    Donation.aggregate([
      { $match: { assignedNgo: ngoId, status: 'delivered', deliveredAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$deliveredAt' }, month: { $month: '$deliveredAt' } },
          mealsDistributed: { $sum: '$estimatedMeals' },
          deliveriesCompleted: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $project: { _id: 0, year: '$_id.year', month: '$_id.month', mealsDistributed: 1, deliveriesCompleted: 1 } },
    ]),
    Donation.aggregate([
      { $match: { assignedNgo: ngoId } },
      { $group: { _id: '$category', count: { $sum: 1 }, meals: { $sum: '$estimatedMeals' } } },
      { $project: { _id: 0, category: '$_id', count: 1, meals: 1 } },
    ]),
    Delivery.aggregate([
      { $match: { ngo: ngoId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
  ]);

  const totalDeliveries = deliveryStatusCounts.reduce((sum, d) => sum + d.count, 0);
  const deliveredCount = deliveryStatusCounts.find((d) => d.status === 'delivered')?.count || 0;
  const deliverySuccessRate = totalDeliveries > 0 ? Math.round((deliveredCount / totalDeliveries) * 100) : 0;

  res.json({
    success: true,
    message: 'Analytics fetched successfully',
    data: {
      monthlyFoodReceived: monthlyReceived,
      mealsDistributedMonthly: monthlyDistributed,
      donationCategories: byCategory,
      deliveryStatusBreakdown: deliveryStatusCounts,
      deliverySuccessRate,
      totalDeliveries,
      deliveredCount,
    },
  });
});

// @desc   "Hunger Heatmap" data — real donation hotspots, NGO coverage, derived demand gaps
// @route  GET /api/ngo/heatmap
const getHeatmap = asyncHandler(async (req, res) => {
  const ACTIVE_DONATION_STATUSES = STATUS_FLOW.filter((s) => s !== 'delivered');

  const [activeDonations, approvedNgos] = await Promise.all([
    Donation.find({ status: { $in: ACTIVE_DONATION_STATUSES } })
      .select('foodName estimatedMeals pickupLocation category expiryTime')
      .limit(500),
    User.find({ role: 'ngo', approvalStatus: 'approved' }).select(
      'name ngoProfile.organizationName ngoProfile.capacity location'
    ),
  ]);

  const ngoCoverage = approvedNgos
    .filter((ngo) => hasRealLocation(ngo.location))
    .map((ngo) => ({
      lat: ngo.location.coordinates[1],
      lng: ngo.location.coordinates[0],
      weight: ngo.ngoProfile?.capacity || 0,
      name: ngo.ngoProfile?.organizationName || ngo.name,
    }));

  const donationHotspots = [];
  const demandGaps = [];

  activeDonations.forEach((donation) => {
    if (!hasRealLocation(donation.pickupLocation)) return;
    const [lng, lat] = donation.pickupLocation.coordinates;

    donationHotspots.push({
      lat,
      lng,
      weight: donation.estimatedMeals || 1,
      foodName: donation.foodName,
      category: donation.category,
    });

    if (!ngoCoverage.length) return;
    let nearestKm = Infinity;
    ngoCoverage.forEach((ngo) => {
      const km = haversineDistanceKm(lat, lng, ngo.lat, ngo.lng);
      if (km < nearestKm) nearestKm = km;
    });

    if (nearestKm > DEMAND_GAP_THRESHOLD_KM) {
      demandGaps.push({
        lat,
        lng,
        weight: Math.round(nearestKm),
        foodName: donation.foodName,
        nearestNgoDistanceKm: Math.round(nearestKm * 10) / 10,
      });
    }
  });

  res.json({
    success: true,
    message: 'Heatmap data fetched successfully',
    data: { donationHotspots, ngoCoverage, demandGaps },
  });
});

module.exports = {
  getDashboard,
  getAvailableFood,
  getRecommendations,
  acceptDonation,
  getRequests,
  getRequestById,
  getNearbyVolunteers,
  assignVolunteer,
  getAnalytics,
  getHeatmap,
};
