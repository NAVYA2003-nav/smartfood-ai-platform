const asyncHandler = require('express-async-handler');

const Delivery = require('../models/Delivery');
const Donation = require('../models/Donation');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { ApiError } = require('../middleware/errorHandler');
const { distanceKmBetween, scoreExpiryUrgency, expiryRiskLabel } = require('../services/recommendationService');
const { checkAndAwardBadges } = require('./rewardsController');

const PAGE_SIZE = 10;
const ACTIVE_STATUSES = ['assigned', 'picked_up', 'on_the_way'];

// Delivery.status ('on_the_way') and Donation.status ('in_transit') were given
// different vocab back in Module 1 and never reconciled — keep both in sync
// from the volunteer side via this explicit mapping rather than touching either enum.
const DELIVERY_TO_DONATION_STATUS = {
  assigned: 'volunteer_assigned',
  picked_up: 'picked_up',
  on_the_way: 'in_transit',
  delivered: 'delivered',
  cancelled: 'cancelled',
};

// Forward-only transitions the volunteer drives. 'assigned' -> 'accepted' is
// modelled as `timestamps_.acceptedAt` rather than a new enum value — purely
// additive, so Module 1's DELIVERY_STATUSES and its pre('save') hook stay intact.
const NEXT_DELIVERY_STATUS = {
  assigned: 'picked_up',
  picked_up: 'on_the_way',
  on_the_way: 'delivered',
};

const STATUS_EVENT = {
  picked_up: 'delivery:picked_up',
  on_the_way: 'delivery:in_transit',
  delivered: 'delivery:completed',
};

const STATUS_NOTIFICATION = {
  picked_up: {
    type: 'status_update',
    title: 'Pickup completed',
    ngoMessage: (volunteer, food) => `${volunteer} picked up "${food}" and is heading your way.`,
    donorMessage: (volunteer, food) => `${volunteer} picked up your donation "${food}".`,
  },
  on_the_way: {
    type: 'status_update',
    title: 'Delivery in transit',
    ngoMessage: (volunteer, food) => `${volunteer} is on the way with "${food}".`,
    donorMessage: (_volunteer, food) => `Your donation "${food}" is on its way to the NGO.`,
  },
  delivered: {
    type: 'delivery_completed',
    title: 'Delivery completed',
    ngoMessage: (volunteer, food) => `${volunteer} delivered "${food}". You can now rate the volunteer.`,
    donorMessage: (_volunteer, food) => `Great news — your donation "${food}" was delivered successfully!`,
  },
};

// Average speeds (km/h) per vehicle type — used only to turn a *real* haversine
// distance into an ETA estimate. The distance itself is never fabricated.
const AVG_SPEED_KMH = { bike: 18, car: 32, van: 28, on_foot: 5, other: 20 };
const speedFor = (vehicleType) => AVG_SPEED_KMH[vehicleType] || AVG_SPEED_KMH.other;
const etaMinutesFor = (distanceKm, vehicleType) => Math.max(1, Math.round((distanceKm / speedFor(vehicleType)) * 60));

const round1 = (n) => Math.round((n || 0) * 10) / 10;

// Maps the raw Delivery.status + the additive acceptedAt flag onto the exact
// lifecycle vocabulary the spec calls for: Assigned -> Accepted -> Picked Up
// -> In Transit -> Delivered (plus Cancelled).
const deriveStage = (delivery) => {
  if (delivery.status === 'assigned') return delivery.timestamps_?.acceptedAt ? 'accepted' : 'assigned';
  if (delivery.status === 'on_the_way') return 'in_transit';
  return delivery.status; // picked_up | delivered | cancelled
};

const STAGE_LABELS = {
  assigned: 'Assigned',
  accepted: 'Accepted',
  picked_up: 'Picked Up',
  in_transit: 'In Transit',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

// Derives the delivery's audit trail / status history straight from its
// timestamps_ — every entry is a real, persisted moment in time, nothing
// fabricated, and it needs no new schema array (Donation already auto-tracks
// its own statusHistory; this is the Delivery-side equivalent, derived).
const buildAuditTrail = (timestamps_ = {}) => {
  const order = [
    ['assigned', timestamps_.assignedAt],
    ['accepted', timestamps_.acceptedAt],
    ['picked_up', timestamps_.pickedUpAt],
    ['in_transit', timestamps_.onTheWayAt],
    ['delivered', timestamps_.deliveredAt],
    ['cancelled', timestamps_.cancelledAt],
  ];
  return order
    .filter(([, at]) => at)
    .map(([stage, at]) => ({ stage, label: STAGE_LABELS[stage], at }));
};

const toDeliveryCard = (delivery, vehicleType) => {
  const donation = delivery.donation && typeof delivery.donation === 'object' ? delivery.donation : null;
  const donor = donation?.donor && typeof donation.donor === 'object' ? donation.donor : null;
  const ngo = delivery.ngo && typeof delivery.ngo === 'object' ? delivery.ngo : null;

  const distanceKm = round1(distanceKmBetween(delivery.pickupLocation, delivery.dropoffLocation));
  const urgency = donation?.expiryTime ? scoreExpiryUrgency(donation.expiryTime) : 0;

  return {
    _id: delivery._id,
    donationId: donation?._id || delivery.donation,
    status: delivery.status,
    stage: deriveStage(delivery),
    stageLabel: STAGE_LABELS[deriveStage(delivery)],
    donor: donor ? { _id: donor._id, name: donor.name, phone: donor.phone } : null,
    ngo: ngo ? { _id: ngo._id, name: ngo.ngoProfile?.organizationName || ngo.name, phone: ngo.phone } : { _id: delivery.ngo },
    foodItem: donation
      ? {
          foodName: donation.foodName,
          quantity: donation.quantity,
          estimatedMeals: donation.estimatedMeals,
          category: donation.category,
          foodType: donation.foodType,
          expiryTime: donation.expiryTime,
        }
      : null,
    pickupAddress: delivery.pickupLocation?.address,
    dropAddress: delivery.dropoffLocation?.address,
    pickupLocation: delivery.pickupLocation,
    dropoffLocation: delivery.dropoffLocation,
    distanceKm,
    etaMinutes: etaMinutesFor(distanceKm, vehicleType),
    priority: donation?.expiryTime ? expiryRiskLabel(urgency) : 'low',
    timestamps: delivery.timestamps_,
    liveLocation: delivery.liveLocation || null,
    lastLocationUpdate: delivery.lastLocationUpdate || null,
    rating: delivery.ngoRatingOfVolunteer?.score ? delivery.ngoRatingOfVolunteer : null,
    createdAt: delivery.createdAt,
    updatedAt: delivery.updatedAt,
  };
};

const DELIVERY_POPULATE = [
  {
    path: 'donation',
    select: 'foodName quantity estimatedMeals category foodType expiryTime donor statusHistory',
    populate: { path: 'donor', select: 'name phone location' },
  },
  { path: 'ngo', select: 'name phone ngoProfile.organizationName location' },
];

// @desc   Volunteer dashboard — stats, active/upcoming deliveries, recent notifications
// @route  GET /api/volunteer/dashboard
const getDashboard = asyncHandler(async (req, res) => {
  const volunteer = req.user;
  const vehicleType = volunteer.volunteerProfile?.vehicleType;

  const [assignedCount, completedCount, cancelledCount, openDeliveries, deliveredDeliveries, recentNotifications] =
    await Promise.all([
      Delivery.countDocuments({ volunteer: volunteer._id, status: { $in: ACTIVE_STATUSES } }),
      Delivery.countDocuments({ volunteer: volunteer._id, status: 'delivered' }),
      Delivery.countDocuments({ volunteer: volunteer._id, status: 'cancelled' }),
      Delivery.find({ volunteer: volunteer._id, status: { $in: ACTIVE_STATUSES } })
        .sort({ createdAt: -1 })
        .limit(20)
        .populate(DELIVERY_POPULATE)
        .lean(),
      Delivery.find({ volunteer: volunteer._id, status: 'delivered' })
        .select('pickupLocation dropoffLocation')
        .lean(),
      Notification.find({ recipient: volunteer._id }).sort({ createdAt: -1 }).limit(5).lean(),
    ]);

  const totalFinal = completedCount + cancelledCount;
  const successRate = totalFinal > 0 ? Math.round((completedCount / totalFinal) * 100) : 0;
  const totalDistanceCoveredKm = round1(
    deliveredDeliveries.reduce((sum, d) => sum + distanceKmBetween(d.pickupLocation, d.dropoffLocation), 0)
  );

  const cards = openDeliveries.map((d) => toDeliveryCard(d, vehicleType));
  const upcomingDeliveries = cards.filter((c) => c.stage === 'assigned');
  const activeDeliveries = cards.filter((c) => c.stage !== 'assigned');

  res.json({
    success: true,
    message: 'Volunteer dashboard fetched successfully',
    data: {
      profile: {
        name: volunteer.name,
        vehicleType,
        isAvailable: volunteer.volunteerProfile?.isAvailable ?? true,
        rating: volunteer.volunteerProfile?.rating || 0,
        rewardsPoints: volunteer.volunteerProfile?.rewardsPoints || 0,
      },
      stats: {
        assignedDeliveries: assignedCount,
        completedDeliveries: completedCount,
        successRate,
        volunteerScore: volunteer.volunteerProfile?.score || 0,
        totalDistanceCoveredKm,
      },
      activeDeliveries,
      upcomingDeliveries,
      recentNotifications,
    },
  });
});

// @desc   Paginated list of this volunteer's deliveries (Donor/NGO/Food/Addresses/Distance/ETA/Priority)
// @route  GET /api/volunteer/deliveries
const getDeliveries = asyncHandler(async (req, res) => {
  const volunteer = req.user;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || PAGE_SIZE);

  const query = { volunteer: volunteer._id };
  if (req.query.status === 'active') query.status = { $in: ACTIVE_STATUSES };
  else if (req.query.status) query.status = req.query.status;

  const [deliveries, total] = await Promise.all([
    Delivery.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(DELIVERY_POPULATE)
      .lean(),
    Delivery.countDocuments(query),
  ]);

  res.json({
    success: true,
    message: 'Deliveries fetched successfully',
    data: {
      deliveries: deliveries.map((d) => toDeliveryCard(d, volunteer.volunteerProfile?.vehicleType)),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    },
  });
});

// @desc   Full delivery detail for the live-navigation view — route waypoints,
//         distance/ETA remaining (computed from the volunteer's last GPS ping), audit trail
// @route  GET /api/volunteer/deliveries/:id
const getDeliveryById = asyncHandler(async (req, res) => {
  const delivery = await Delivery.findOne({ _id: req.params.id, volunteer: req.user._id }).populate(DELIVERY_POPULATE);
  if (!delivery) throw new ApiError(404, 'Delivery not found');

  const vehicleType = req.user.volunteerProfile?.vehicleType;
  const card = toDeliveryCard(delivery.toObject(), vehicleType);

  const headingToPickup = delivery.status === 'assigned';
  const nextWaypoint = headingToPickup ? delivery.pickupLocation : delivery.dropoffLocation;

  let distanceRemainingKm = card.distanceKm;
  let etaRemainingMinutes = card.etaMinutes;
  if (delivery.liveLocation?.coordinates?.length === 2) {
    distanceRemainingKm = round1(distanceKmBetween(delivery.liveLocation, nextWaypoint));
    etaRemainingMinutes = etaMinutesFor(distanceRemainingKm, vehicleType);
  }

  res.json({
    success: true,
    message: 'Delivery fetched successfully',
    data: {
      delivery: card,
      navigation: {
        volunteer: delivery.liveLocation || null,
        donor: delivery.donation?.donor?.location || delivery.pickupLocation,
        ngo: delivery.ngo?.location || delivery.dropoffLocation,
        pickup: delivery.pickupLocation,
        dropoff: delivery.dropoffLocation,
        nextWaypoint: headingToPickup ? 'pickup' : 'dropoff',
        distanceRemainingKm,
        etaRemainingMinutes,
      },
      auditTrail: buildAuditTrail(delivery.timestamps_),
    },
  });
});

// @desc   Volunteer accepts an assigned delivery — Assigned -> Accepted
// @route  POST /api/volunteer/deliveries/:id/accept
const acceptDelivery = asyncHandler(async (req, res) => {
  const delivery = await Delivery.findOne({ _id: req.params.id, volunteer: req.user._id });
  if (!delivery) throw new ApiError(404, 'Delivery not found');
  if (delivery.status !== 'assigned' || delivery.timestamps_?.acceptedAt) {
    throw new ApiError(400, `This delivery is already '${deriveStage(delivery)}'`);
  }

  delivery.timestamps_.acceptedAt = new Date();
  await delivery.save();

  const donation = await Donation.findById(delivery.donation).select('foodName');

  await Notification.create({
    recipient: delivery.ngo,
    type: 'status_update',
    title: 'Volunteer accepted the delivery',
    message: `${req.user.name} accepted the delivery for "${donation?.foodName || 'your request'}".`,
    templateKey: donation?.foodName ? 'volunteerAcceptedDelivery' : 'volunteerAcceptedDeliveryGeneric',
    data: donation?.foodName ? { name: req.user.name, foodName: donation.foodName } : { name: req.user.name },
    relatedDonation: delivery.donation,
    relatedDelivery: delivery._id,
    priority: 'normal',
  });

  const io = req.app.get('io');
  if (io) {
    io.to(String(delivery.ngo)).emit('delivery:accepted', {
      deliveryId: delivery._id,
      donationId: delivery.donation,
      volunteer: { id: req.user._id, name: req.user.name },
      acceptedAt: delivery.timestamps_.acceptedAt,
    });
  }

  res.json({ success: true, message: 'Delivery accepted', data: { delivery } });
});

// @desc   Advance a delivery through Picked Up -> In Transit -> Delivered
// @route  PATCH /api/volunteer/deliveries/:id/status
const updateDeliveryStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  const delivery = await Delivery.findOne({ _id: req.params.id, volunteer: req.user._id });
  if (!delivery) throw new ApiError(404, 'Delivery not found');

  const expectedNext = NEXT_DELIVERY_STATUS[delivery.status];
  if (!expectedNext || expectedNext !== status) {
    throw new ApiError(400, `Cannot move from '${deriveStage(delivery)}' to '${STAGE_LABELS[status] || status}'`);
  }
  if (status === 'picked_up' && !delivery.timestamps_?.acceptedAt) {
    throw new ApiError(400, 'Accept the delivery before marking it picked up');
  }

  delivery.status = status;
  await delivery.save();

  const donation = await Donation.findById(delivery.donation);
  const mappedDonationStatus = DELIVERY_TO_DONATION_STATUS[status];
  if (donation && mappedDonationStatus && donation.status !== mappedDonationStatus) {
    donation.status = mappedDonationStatus;
    await donation.save();
  }

  if (status === 'delivered') {
    // Base reward: 50 pts; bonus 25 pts if delivered quickly (within 3h of assignment)
    const assignedAt = delivery.timestamps_?.assignedAt;
    const deliveredAt = delivery.timestamps_?.deliveredAt || new Date();
    const elapsedMs = assignedAt ? deliveredAt - assignedAt : Infinity;
    const isOnTime = elapsedMs <= 3 * 60 * 60 * 1000; // 3 hours
    const pointsEarned = 50 + (isOnTime ? 25 : 0);

    await User.findByIdAndUpdate(req.user._id, {
      $inc: {
        'volunteerProfile.completedDeliveries': 1,
        'volunteerProfile.rewardsPoints': pointsEarned,
        'volunteerProfile.score': 5,
      },
    });

    const io = req.app.get('io');

    // Check and award any newly unlocked badges
    const newBadges = await checkAndAwardBadges(req.user._id, 'volunteer', io).catch(() => []);

    // Emit reward:earned socket event to the volunteer's personal room
    if (io) {
      const message = isOnTime
        ? `Delivery completed on time! +${pointsEarned} points 🎉`
        : `Delivery completed! +${pointsEarned} points`;
      io.to(String(req.user._id)).emit('reward:earned', {
        type: 'points',
        points: pointsEarned,
        message,
        newBadges: newBadges.map((b) => ({ name: b.name, tier: b.tier, icon: b.icon })),
      });

      // A completed delivery moves meals-saved/environmental-impact counters
      // and every leaderboard (donor/NGO/volunteer) — broadcast globally
      // rather than only to the rooms above, so live counters refresh app-wide.
      io.emit('stats:update', { reason: 'delivery:delivered' });
      io.emit('leaderboard:update', { reason: 'delivery:delivered' });
    }

    // Create reward notification for the volunteer
    await Notification.create({
      recipient: req.user._id,
      type: 'system',
      title: `+${pointsEarned} reward points earned`,
      message: isOnTime
        ? `Great job! You completed the delivery on time and earned ${pointsEarned} points (50 base + 25 on-time bonus).`
        : `You completed the delivery and earned ${pointsEarned} reward points. Keep it up!`,
      templateKey: isOnTime ? 'rewardPointsOnTime' : 'rewardPointsEarned',
      data: { points: pointsEarned },
      relatedDelivery: delivery._id,
      priority: 'normal',
    });
  }

  const meta = STATUS_NOTIFICATION[status];
  const foodName = donation?.foodName || 'the donation';
  await Notification.insertMany([
    {
      recipient: delivery.ngo,
      type: meta.type,
      title: meta.title,
      message: meta.ngoMessage(req.user.name, foodName),
      relatedDonation: delivery.donation,
      relatedDelivery: delivery._id,
      priority: status === 'delivered' ? 'high' : 'normal',
    },
    {
      recipient: delivery.donor,
      type: meta.type,
      title: meta.title,
      message: meta.donorMessage(req.user.name, foodName),
      relatedDonation: delivery.donation,
      relatedDelivery: delivery._id,
      priority: status === 'delivered' ? 'high' : 'normal',
    },
  ]);

  const io = req.app.get('io');
  if (io) {
    const payload = {
      deliveryId: delivery._id,
      donationId: delivery.donation,
      status: delivery.status,
      stage: deriveStage(delivery),
      at: new Date(),
    };
    io.to(String(delivery.ngo)).emit(STATUS_EVENT[status], payload);
    io.to(String(delivery.donor)).emit(STATUS_EVENT[status], payload);
  }

  res.json({
    success: true,
    message: `Delivery marked as ${STAGE_LABELS[deriveStage(delivery)] || STAGE_LABELS[status] || status}`,
    data: { delivery, donation },
  });
});

// @desc   Paginated delivery history (delivered/cancelled) with ratings, date range
// @route  GET /api/volunteer/history
const getHistory = asyncHandler(async (req, res) => {
  const volunteer = req.user;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || PAGE_SIZE);

  const query = { volunteer: volunteer._id, status: { $in: ['delivered', 'cancelled'] } };
  if (req.query.status && ['delivered', 'cancelled'].includes(req.query.status)) query.status = req.query.status;

  if (req.query.dateFrom || req.query.dateTo) {
    query.updatedAt = {};
    if (req.query.dateFrom) query.updatedAt.$gte = new Date(req.query.dateFrom);
    if (req.query.dateTo) {
      const to = new Date(req.query.dateTo);
      to.setHours(23, 59, 59, 999);
      query.updatedAt.$lte = to;
    }
  }

  const [deliveries, total] = await Promise.all([
    Delivery.find(query)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(DELIVERY_POPULATE)
      .lean(),
    Delivery.countDocuments(query),
  ]);

  res.json({
    success: true,
    message: 'Delivery history fetched successfully',
    data: {
      deliveries: deliveries.map((d) => ({
        ...toDeliveryCard(d, volunteer.volunteerProfile?.vehicleType),
        completedAt: d.timestamps_?.deliveredAt || d.timestamps_?.cancelledAt || d.updatedAt,
      })),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    },
  });
});

// @desc   Volunteer analytics — deliveries completed, distance covered, success rate, rating trend
// @route  GET /api/volunteer/analytics
const getAnalytics = asyncHandler(async (req, res) => {
  const volunteer = req.user;
  const volunteerId = volunteer._id;

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [monthlyGroups, ratedDeliveries, statusCounts] = await Promise.all([
    Delivery.aggregate([
      { $match: { volunteer: volunteerId, status: 'delivered', 'timestamps_.deliveredAt': { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$timestamps_.deliveredAt' }, month: { $month: '$timestamps_.deliveredAt' } },
          deliveriesCompleted: { $sum: 1 },
          pickups: { $push: '$pickupLocation' },
          dropoffs: { $push: '$dropoffLocation' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Delivery.find({ volunteer: volunteerId, 'ngoRatingOfVolunteer.score': { $exists: true } })
      .select('ngoRatingOfVolunteer')
      .sort({ 'ngoRatingOfVolunteer.ratedAt': 1 })
      .lean(),
    Delivery.aggregate([{ $match: { volunteer: volunteerId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);

  // Distance is computed per-delivery via the same real haversine helper used
  // everywhere else (no $geoNear inside $group — and no fabricated totals).
  const monthlyDeliveries = monthlyGroups.map((g) => ({
    year: g._id.year,
    month: g._id.month,
    deliveriesCompleted: g.deliveriesCompleted,
    distanceCoveredKm: round1(g.pickups.reduce((sum, pickup, i) => sum + distanceKmBetween(pickup, g.dropoffs[i]), 0)),
  }));

  const ratingTrend = ratedDeliveries.map((d) => ({
    ratedAt: d.ngoRatingOfVolunteer.ratedAt,
    score: d.ngoRatingOfVolunteer.score,
  }));

  const delivered = statusCounts.find((s) => s._id === 'delivered')?.count || 0;
  const cancelled = statusCounts.find((s) => s._id === 'cancelled')?.count || 0;
  const totalFinal = delivered + cancelled;
  const successRate = totalFinal > 0 ? Math.round((delivered / totalFinal) * 100) : 0;

  res.json({
    success: true,
    message: 'Volunteer analytics fetched successfully',
    data: {
      monthlyDeliveries,
      ratingTrend,
      successRate,
      deliveredCount: delivered,
      cancelledCount: cancelled,
      averageRating: volunteer.volunteerProfile?.rating || 0,
      totalReviews: ratedDeliveries.length,
    },
  });
});

module.exports = {
  getDashboard,
  getDeliveries,
  getDeliveryById,
  acceptDelivery,
  updateDeliveryStatus,
  getHistory,
  getAnalytics,
};
