/**
 * Rewards & Gamification + Leaderboard controller
 *
 * Routes to add to app.js:
 *   const rewardsRoutes    = require('./routes/rewardsRoutes');
 *   const leaderboardRoutes = require('./routes/leaderboardRoutes');
 *   app.use('/api/rewards',     rewardsRoutes);
 *   app.use('/api/leaderboard', leaderboardRoutes);
 */

const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');

const User = require('../models/User');
const Donation = require('../models/Donation');
const Delivery = require('../models/Delivery');
const Badge = require('../models/Badge');
const UserBadge = require('../models/UserBadge');
const Notification = require('../models/Notification');
const { ApiError } = require('../middleware/errorHandler');

const PAGE_SIZE = 20;

// ─── Internal: check stats and award any newly-unlocked badges ────────────────

/**
 * Check a user's current statistics against all badge criteria for their role
 * and award any badges they have earned but not yet received.
 *
 * @param {string|ObjectId} userId
 * @param {'donor'|'volunteer'|'ngo'} role
 * @param {object} [io]  Socket.io instance — passed to emit reward events
 * @returns {Promise<Array>} Array of newly awarded Badge documents
 */
async function checkAndAwardBadges(userId, role, io) {
  const user = await User.findById(userId).lean();
  if (!user) return [];

  // Resolve the relevant stat value based on role + statField
  const getStat = (statField) => {
    if (role === 'donor') {
      if (statField === 'totalDonations') return user.donorProfile?.totalDonations ?? 0;
    }
    if (role === 'volunteer') {
      if (statField === 'completedDeliveries') return user.volunteerProfile?.completedDeliveries ?? 0;
    }
    if (role === 'ngo') {
      if (statField === 'beneficiariesServed') return user.ngoProfile?.beneficiariesServed ?? 0;
    }
    return 0;
  };

  // Load all active badges for this role
  const badges = await Badge.find({ category: role, isActive: true }).lean();
  if (!badges.length) return [];

  // Load badges the user has already earned (just ids)
  const existing = await UserBadge.find({ user: userId }).select('badge').lean();
  const earnedIds = new Set(existing.map((ub) => String(ub.badge)));

  const newlyEarned = [];
  const userBadgeDocs = [];

  for (const badge of badges) {
    if (earnedIds.has(String(badge._id))) continue;

    const stat = getStat(badge.statField);
    if (stat < badge.threshold) continue;

    // Extra check for Delivery Expert: also needs 4.5+ rating
    if (badge.slug === 'volunteer-delivery-expert') {
      const rating = user.volunteerProfile?.rating ?? 0;
      if (rating < 4.5) continue;
    }

    userBadgeDocs.push({
      user: userId,
      badge: badge._id,
      earnedAt: new Date(),
      context: `Earned by reaching ${stat} ${badge.statField}`,
    });
    newlyEarned.push(badge);
  }

  if (!newlyEarned.length) return [];

  // Bulk insert — ignore duplicates (race condition safety)
  await UserBadge.insertMany(userBadgeDocs, { ordered: false }).catch(() => {});

  // Notify user of each newly earned badge
  const notifications = newlyEarned.map((badge) => ({
    recipient: userId,
    type: 'system',
    title: `Badge earned: ${badge.name}`,
    message: `Congratulations! You earned the "${badge.name}" (${badge.tier}) badge. ${badge.description}`,
    priority: badge.tier === 'diamond' || badge.tier === 'platinum' ? 'high' : 'normal',
  }));
  await Notification.insertMany(notifications, { ordered: false }).catch(() => {});

  // Emit socket events
  if (io) {
    for (const badge of newlyEarned) {
      io.to(String(userId)).emit('reward:earned', {
        type: 'badge',
        badge: {
          _id: badge._id,
          name: badge.name,
          tier: badge.tier,
          icon: badge.icon,
          color: badge.color,
          description: badge.description,
        },
        message: `🏅 New badge earned: ${badge.name}!`,
      });
    }
  }

  return newlyEarned;
}

// ─── GET /api/rewards/me ──────────────────────────────────────────────────────

// @desc   Get the current user's rewards: points, badges, recent badge history
// @route  GET /api/rewards/me
// @access Private (any role)
const getMyRewards = asyncHandler(async (req, res) => {
  const user = req.user;
  const role = user.role;

  // Resolve points for each role
  let points = 0;
  let stats = {};
  if (role === 'volunteer') {
    points = user.volunteerProfile?.rewardsPoints ?? 0;
    stats = {
      completedDeliveries: user.volunteerProfile?.completedDeliveries ?? 0,
      rating: user.volunteerProfile?.rating ?? 0,
      score: user.volunteerProfile?.score ?? 0,
    };
  } else if (role === 'donor') {
    points = user.donorProfile?.impactScore ?? 0;
    stats = {
      totalDonations: user.donorProfile?.totalDonations ?? 0,
      mealsSaved: user.donorProfile?.mealsSaved ?? 0,
      impactScore: user.donorProfile?.impactScore ?? 0,
    };
  } else if (role === 'ngo') {
    points = user.ngoProfile?.mealsDistributed ?? 0;
    stats = {
      beneficiariesServed: user.ngoProfile?.beneficiariesServed ?? 0,
      mealsDistributed: user.ngoProfile?.mealsDistributed ?? 0,
      foodReceived: user.ngoProfile?.foodReceived ?? 0,
      rating: user.ngoProfile?.rating ?? 0,
    };
  }

  // All badges this user has earned
  const userBadges = await UserBadge.find({ user: user._id })
    .populate('badge')
    .sort({ earnedAt: -1 })
    .lean();

  // All badges available for this role (for progress display)
  const allBadges = await Badge.find({ category: role, isActive: true }).sort({ threshold: 1 }).lean();
  const earnedBadgeIds = new Set(userBadges.map((ub) => String(ub.badge?._id)));

  const badgesWithProgress = allBadges.map((badge) => {
    const earned = earnedBadgeIds.has(String(badge._id));
    let current = 0;
    if (role === 'donor' && badge.statField === 'totalDonations') current = stats.totalDonations ?? 0;
    if (role === 'volunteer' && badge.statField === 'completedDeliveries') current = stats.completedDeliveries ?? 0;
    if (role === 'ngo' && badge.statField === 'beneficiariesServed') current = stats.beneficiariesServed ?? 0;

    return {
      ...badge,
      earned,
      earnedAt: earned ? userBadges.find((ub) => String(ub.badge?._id) === String(badge._id))?.earnedAt : null,
      progress: {
        current: Math.min(current, badge.threshold),
        required: badge.threshold,
        percentage: Math.min(100, Math.round((current / badge.threshold) * 100)),
      },
    };
  });

  // Leaderboard rank for this user (all-time, their role)
  let rank = null;
  try {
    rank = await _computeUserRank(user._id, role);
  } catch (_) {}

  res.json({
    success: true,
    data: {
      points,
      role,
      stats,
      rank,
      badges: badgesWithProgress,
      recentBadges: userBadges.slice(0, 5),
      totalBadgesEarned: userBadges.length,
      totalBadgesAvailable: allBadges.length,
    },
  });
});

// ─── GET /api/rewards/badges ──────────────────────────────────────────────────

// @desc   List all available badges, optionally filtered by category
// @route  GET /api/rewards/badges?category=donor|volunteer|ngo
// @access Public
const getBadges = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.query.category) {
    const cats = ['donor', 'volunteer', 'ngo'];
    if (!cats.includes(req.query.category)) throw new ApiError(400, 'Invalid category');
    filter.category = req.query.category;
  }

  const badges = await Badge.find(filter).sort({ category: 1, threshold: 1 }).lean();

  res.json({
    success: true,
    data: { badges },
  });
});

// ─── GET /api/leaderboard ─────────────────────────────────────────────────────

// @desc   Live leaderboard — top donors, volunteers, or NGOs
// @route  GET /api/leaderboard?role=donor|volunteer|ngo&period=weekly|monthly|all-time&page=1&limit=20
// @access Public
const getLeaderboard = asyncHandler(async (req, res) => {
  const role = req.query.role || 'donor';
  const period = req.query.period || 'all-time';
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(PAGE_SIZE, Number(req.query.limit) || PAGE_SIZE);
  const skip = (page - 1) * limit;

  if (!['donor', 'volunteer', 'ngo'].includes(role)) throw new ApiError(400, 'role must be donor, volunteer, or ngo');
  if (!['weekly', 'monthly', 'all-time'].includes(period)) throw new ApiError(400, 'period must be weekly, monthly, or all-time');

  let entries;
  let total;

  if (period === 'all-time') {
    [entries, total] = await _allTimeLeaderboard(role, skip, limit);
  } else {
    const days = period === 'weekly' ? 7 : 30;
    [entries, total] = await _periodLeaderboard(role, days, skip, limit);
  }

  // Assign rank based on position in results
  const ranked = entries.map((entry, idx) => ({
    rank: skip + idx + 1,
    ...entry,
  }));

  res.json({
    success: true,
    data: {
      leaderboard: ranked,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      role,
      period,
    },
  });
});

// ─── Leaderboard helpers ──────────────────────────────────────────────────────

async function _allTimeLeaderboard(role, skip, limit) {
  let sortField, scoreExpr, metricsProjection;

  if (role === 'donor') {
    sortField = 'donorProfile.totalDonations';
    scoreExpr = '$donorProfile.totalDonations';
    metricsProjection = {
      donations: '$donorProfile.totalDonations',
      meals: '$donorProfile.mealsSaved',
    };
  } else if (role === 'volunteer') {
    sortField = 'volunteerProfile.completedDeliveries';
    scoreExpr = '$volunteerProfile.completedDeliveries';
    metricsProjection = {
      deliveries: '$volunteerProfile.completedDeliveries',
      rating: '$volunteerProfile.rating',
      points: '$volunteerProfile.rewardsPoints',
    };
  } else {
    // ngo
    sortField = 'ngoProfile.beneficiariesServed';
    scoreExpr = '$ngoProfile.beneficiariesServed';
    metricsProjection = {
      beneficiaries: '$ngoProfile.beneficiariesServed',
      meals: '$ngoProfile.mealsDistributed',
      rating: '$ngoProfile.rating',
    };
  }

  const matchFilter = {
    role,
    isActive: true,
    isSuspended: false,
    ...(role !== 'donor' ? { approvalStatus: 'approved' } : {}),
  };

  const pipeline = [
    { $match: matchFilter },
    { $sort: { [sortField]: -1 } },
    {
      $facet: {
        entries: [
          { $skip: skip },
          { $limit: limit },
          {
            $project: {
              name: 1,
              avatar: 1,
              role: 1,
              city: '$location.city',
              score: scoreExpr,
              metrics: metricsProjection,
            },
          },
        ],
        totalCount: [{ $count: 'count' }],
      },
    },
  ];

  const [result] = await User.aggregate(pipeline);
  const entries = result.entries || [];
  const total = result.totalCount[0]?.count || 0;
  return [entries, total];
}

async function _periodLeaderboard(role, days, skip, limit) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  let pipeline;

  if (role === 'donor') {
    pipeline = [
      { $match: { createdAt: { $gte: since }, status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: '$donor',
          donations: { $sum: 1 },
          meals: { $sum: '$estimatedMeals' },
        },
      },
      { $sort: { donations: -1 } },
      {
        $facet: {
          entries: [
            { $skip: skip },
            { $limit: limit },
            {
              $lookup: {
                from: 'users',
                localField: '_id',
                foreignField: '_id',
                as: 'user',
              },
            },
            { $unwind: '$user' },
            {
              $project: {
                _id: '$user._id',
                name: '$user.name',
                avatar: '$user.avatar',
                role: '$user.role',
                city: '$user.location.city',
                score: '$donations',
                metrics: { donations: '$donations', meals: '$meals' },
              },
            },
          ],
          totalCount: [{ $count: 'count' }],
        },
      },
    ];
    const [result] = await Donation.aggregate(pipeline);
    return [result.entries || [], result.totalCount[0]?.count || 0];
  }

  if (role === 'volunteer') {
    pipeline = [
      { $match: { 'timestamps_.deliveredAt': { $gte: since }, status: 'delivered' } },
      {
        $group: {
          _id: '$volunteer',
          deliveries: { $sum: 1 },
          avgRating: { $avg: '$ngoRatingOfVolunteer.score' },
        },
      },
      { $sort: { deliveries: -1 } },
      {
        $facet: {
          entries: [
            { $skip: skip },
            { $limit: limit },
            {
              $lookup: {
                from: 'users',
                localField: '_id',
                foreignField: '_id',
                as: 'user',
              },
            },
            { $unwind: '$user' },
            {
              $project: {
                _id: '$user._id',
                name: '$user.name',
                avatar: '$user.avatar',
                role: '$user.role',
                city: '$user.location.city',
                score: '$deliveries',
                metrics: {
                  deliveries: '$deliveries',
                  rating: { $ifNull: ['$avgRating', 0] },
                  points: '$user.volunteerProfile.rewardsPoints',
                },
              },
            },
          ],
          totalCount: [{ $count: 'count' }],
        },
      },
    ];
    const [result] = await Delivery.aggregate(pipeline);
    return [result.entries || [], result.totalCount[0]?.count || 0];
  }

  // NGO — accepted donations in period
  pipeline = [
    {
      $match: {
        assignedNgo: { $exists: true, $ne: null },
        status: { $in: ['delivered', 'volunteer_assigned', 'picked_up', 'in_transit'] },
        updatedAt: { $gte: since },
      },
    },
    {
      $group: {
        _id: '$assignedNgo',
        meals: { $sum: '$estimatedMeals' },
        donations: { $sum: 1 },
      },
    },
    { $sort: { meals: -1 } },
    {
      $facet: {
        entries: [
          { $skip: skip },
          { $limit: limit },
          {
            $lookup: {
              from: 'users',
              localField: '_id',
              foreignField: '_id',
              as: 'user',
            },
          },
          { $unwind: '$user' },
          {
            $project: {
              _id: '$user._id',
              name: '$user.ngoProfile.organizationName',
              avatar: '$user.avatar',
              role: '$user.role',
              city: '$user.location.city',
              score: '$meals',
              metrics: {
                beneficiaries: '$meals',
                meals: '$meals',
                rating: '$user.ngoProfile.rating',
              },
            },
          },
        ],
        totalCount: [{ $count: 'count' }],
      },
    },
  ];
  const [result] = await Donation.aggregate(pipeline);
  return [result.entries || [], result.totalCount[0]?.count || 0];
}

async function _computeUserRank(userId, role) {
  // Count how many users outrank this user (score = primary metric)
  const user = await User.findById(userId).lean();
  if (!user) return null;

  let score = 0;
  let sortField = '';
  const matchFilter = { role, isActive: true, isSuspended: false };
  if (role !== 'donor') matchFilter.approvalStatus = 'approved';

  if (role === 'donor') {
    score = user.donorProfile?.totalDonations ?? 0;
    sortField = 'donorProfile.totalDonations';
  } else if (role === 'volunteer') {
    score = user.volunteerProfile?.completedDeliveries ?? 0;
    sortField = 'volunteerProfile.completedDeliveries';
  } else {
    score = user.ngoProfile?.beneficiariesServed ?? 0;
    sortField = 'ngoProfile.beneficiariesServed';
  }

  const above = await User.countDocuments({
    ...matchFilter,
    [sortField]: { $gt: score },
  });
  return above + 1;
}

module.exports = {
  getMyRewards,
  getBadges,
  getLeaderboard,
  checkAndAwardBadges,
};
