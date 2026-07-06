// Mount in app.js: app.use('/api/ratings', ratingRoutes)
const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const Delivery = require('../models/Delivery');
const User = require('../models/User');
const { ApiError } = require('../middleware/errorHandler');

// Which Delivery field each ratingType writes to
const RATING_FIELD_MAP = {
  donor_rates_volunteer: 'donorRatingOfVolunteer',
  donor_rates_ngo:       'donorRatingOfNgo',
  volunteer_rates_donor: 'volunteerRatingOfDonor',
  volunteer_rates_ngo:   'volunteerRatingOfNgo',
  ngo_rates_volunteer:   'ngoRatingOfVolunteer',
  ngo_rates_donor:       'ngoRatingOfDonor',
};

// Which role is allowed to submit each ratingType
const ALLOWED_ROLE = {
  donor_rates_volunteer: 'donor',
  donor_rates_ngo:       'donor',
  volunteer_rates_donor: 'volunteer',
  volunteer_rates_ngo:   'volunteer',
  ngo_rates_volunteer:   'ngo',
  ngo_rates_donor:       'ngo',
};

// Who is the "rated party" on the delivery for each type (field on Delivery)
const RATED_PARTY_FIELD = {
  donor_rates_volunteer: 'volunteer',
  donor_rates_ngo:       'ngo',
  volunteer_rates_donor: 'donor',
  volunteer_rates_ngo:   'ngo',
  ngo_rates_volunteer:   'volunteer',
  ngo_rates_donor:       'donor',
};

// Which User profile sub-doc gets the rolling rating update
const PROFILE_RATING = {
  ngo:       'ngoProfile.rating',
  volunteer: 'volunteerProfile.rating',
};

/**
 * POST /api/ratings
 * Body: { deliveryId, ratingType, score, feedback? }
 */
exports.submitRating = asyncHandler(async (req, res) => {
  const { deliveryId, ratingType, score, feedback } = req.body;

  if (!deliveryId || !ratingType || score == null) {
    throw new ApiError(400, 'deliveryId, ratingType and score are required');
  }
  if (!RATING_FIELD_MAP[ratingType]) {
    throw new ApiError(400, `Invalid ratingType. Allowed: ${Object.keys(RATING_FIELD_MAP).join(', ')}`);
  }
  const parsedScore = Number(score);
  if (!Number.isInteger(parsedScore) || parsedScore < 1 || parsedScore > 5) {
    throw new ApiError(400, 'score must be an integer between 1 and 5');
  }
  if (!mongoose.Types.ObjectId.isValid(deliveryId)) {
    throw new ApiError(400, 'Invalid deliveryId');
  }

  const requiredRole = ALLOWED_ROLE[ratingType];
  if (req.user.role !== requiredRole) {
    throw new ApiError(403, `Only a ${requiredRole} can submit a "${ratingType}" rating`);
  }

  const delivery = await Delivery.findById(deliveryId);
  if (!delivery) throw new ApiError(404, 'Delivery not found');
  if (delivery.status !== 'delivered') {
    throw new ApiError(400, 'Ratings can only be submitted after delivery is completed');
  }

  // Verify the requesting user is actually involved in this delivery
  const userIdStr = String(req.user._id);
  const involvedField = requiredRole; // 'donor' | 'volunteer' | 'ngo'
  if (String(delivery[involvedField]) !== userIdStr) {
    throw new ApiError(403, 'You are not a participant in this delivery');
  }

  const fieldName = RATING_FIELD_MAP[ratingType];
  if (delivery[fieldName]?.score != null) {
    throw new ApiError(409, 'You have already submitted this rating');
  }

  delivery[fieldName] = { score: parsedScore, feedback: feedback?.trim() || '', ratedAt: new Date() };
  await delivery.save();

  // Update the rated user's rolling average rating in their profile (volunteer / ngo only)
  const ratedPartyField = RATED_PARTY_FIELD[ratingType];
  const ratedUserId = delivery[ratedPartyField];
  const profilePath = PROFILE_RATING[ratedPartyField];

  if (profilePath && ratedUserId) {
    // Collect all scores for this user across all deliveries where they appear as rated party
    const roleProfileKey = ratedPartyField === 'volunteer'
      ? 'donorRatingOfVolunteer.score'
      : ratedPartyField === 'ngo'
        ? ['donorRatingOfNgo.score', 'volunteerRatingOfNgo.score']
        : null;

    if (roleProfileKey) {
      const keys = Array.isArray(roleProfileKey) ? roleProfileKey : [roleProfileKey];
      // Build $or match for all rating fields targeting this user
      const orClauses = keys.map((k) => ({ [ratedPartyField]: ratedUserId, [k]: { $exists: true } }));
      const allRatedDeliveries = await Delivery.find({ $or: orClauses })
        .select(keys.join(' '))
        .lean();

      const scores = [];
      for (const d of allRatedDeliveries) {
        for (const k of keys) {
          const parts = k.split('.');
          const val = parts.reduce((o, p) => (o ? o[p] : undefined), d);
          if (val != null) scores.push(val);
        }
      }

      if (scores.length > 0) {
        const avg = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10;
        const profileField = profilePath.split('.');
        await User.findByIdAndUpdate(ratedUserId, {
          $set: { [`${profileField[0]}.${profileField[1]}`]: avg },
        });
      }
    }
  }

  // Notify the rated party
  try {
    const Notification = require('../models/Notification');
    const raterName = req.user.name || 'Someone';
    await Notification.create({
      recipient: ratedUserId,
      type: 'system',
      title: 'New rating received',
      message: `${raterName} rated you ${parsedScore}/5 for your participation in a food delivery.`,
      templateKey: 'ratingReceived',
      data: { raterName, score: parsedScore },
      relatedDelivery: delivery._id,
      priority: 'low',
    });
    const io = req.app.get('io');
    if (io) {
      io.to(String(ratedUserId)).emit('notification:new', {
        type: 'system',
        title: 'New rating received',
        message: `${raterName} rated you ${parsedScore}/5`,
      });
    }
  } catch (_) { /* non-critical */ }

  res.json({ success: true, message: 'Rating submitted successfully', data: { fieldName, score: parsedScore } });
});

/**
 * GET /api/ratings/me
 * Returns ratings received by the logged-in user
 */
exports.getMyRatings = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const role = req.user.role;

  // Determine which fields hold ratings directed AT this role
  const ratingFieldsByRole = {
    volunteer: ['ngoRatingOfVolunteer', 'donorRatingOfVolunteer'],
    ngo:       ['volunteerRatingOfNgo', 'donorRatingOfNgo'],
    donor:     ['volunteerRatingOfDonor', 'ngoRatingOfDonor'],
  };

  const fields = ratingFieldsByRole[role] || [];
  const deliveries = await Delivery.find({
    [role]: userId,
    $or: fields.map((f) => ({ [`${f}.score`]: { $exists: true } })),
  })
    .select(fields.join(' ') + ' createdAt donor ngo volunteer')
    .populate('donor', 'name avatar')
    .populate('ngo', 'name ngoProfile.organizationName avatar')
    .populate('volunteer', 'name avatar')
    .lean();

  const ratings = [];
  for (const d of deliveries) {
    for (const f of fields) {
      if (d[f]?.score != null) {
        ratings.push({
          deliveryId: d._id,
          field: f,
          score: d[f].score,
          feedback: d[f].feedback,
          ratedAt: d[f].ratedAt,
          ratedBy: d.donor || d.ngo || d.volunteer,
        });
      }
    }
  }

  const scores = ratings.map((r) => r.score);
  const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  scores.forEach((s) => { breakdown[s] = (breakdown[s] || 0) + 1; });
  const averageScore = scores.length
    ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
    : null;

  res.json({ success: true, data: { ratings, averageScore, totalRatings: ratings.length, breakdown } });
});

// Which Delivery rating fields hold ratings GIVEN BY each role, and who the target is
const GIVEN_RATING_FIELDS_BY_ROLE = {
  donor: [
    { field: 'donorRatingOfNgo', targetField: 'ngo', targetLabel: 'ngo' },
    { field: 'donorRatingOfVolunteer', targetField: 'volunteer', targetLabel: 'volunteer' },
  ],
  volunteer: [
    { field: 'volunteerRatingOfDonor', targetField: 'donor', targetLabel: 'donor' },
    { field: 'volunteerRatingOfNgo', targetField: 'ngo', targetLabel: 'ngo' },
  ],
  ngo: [
    { field: 'ngoRatingOfVolunteer', targetField: 'volunteer', targetLabel: 'volunteer' },
    { field: 'ngoRatingOfDonor', targetField: 'donor', targetLabel: 'donor' },
  ],
};

/**
 * GET /api/ratings/given
 * Returns ratings the logged-in user has submitted about others
 */
exports.getMyGivenRatings = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const role = req.user.role;
  const mappings = GIVEN_RATING_FIELDS_BY_ROLE[role] || [];

  const deliveries = await Delivery.find({
    [role]: userId,
    $or: mappings.map((m) => ({ [`${m.field}.score`]: { $exists: true } })),
  })
    .select([...mappings.map((m) => m.field), 'createdAt', 'foodName', 'donor', 'ngo', 'volunteer'].join(' '))
    .populate('donor', 'name avatar')
    .populate('ngo', 'name ngoProfile.organizationName avatar')
    .populate('volunteer', 'name avatar')
    .sort({ createdAt: -1 })
    .lean();

  const ratings = [];
  for (const d of deliveries) {
    for (const m of mappings) {
      if (d[m.field]?.score != null) {
        ratings.push({
          deliveryId: d._id,
          field: m.field,
          targetLabel: m.targetLabel,
          target: d[m.targetField],
          score: d[m.field].score,
          feedback: d[m.field].feedback,
          ratedAt: d[m.field].ratedAt,
        });
      }
    }
  }

  res.json({ success: true, data: { ratings, totalRatings: ratings.length } });
});

/**
 * GET /api/ratings/user/:userId
 * Returns ratings received by any user (public profile view)
 */
exports.getRatingsForUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(userId)) throw new ApiError(400, 'Invalid userId');

  const targetUser = await User.findById(userId).select('role name').lean();
  if (!targetUser) throw new ApiError(404, 'User not found');

  const role = targetUser.role;
  const ratingFieldsByRole = {
    volunteer: ['ngoRatingOfVolunteer', 'donorRatingOfVolunteer'],
    ngo:       ['volunteerRatingOfNgo', 'donorRatingOfNgo'],
    donor:     ['volunteerRatingOfDonor', 'ngoRatingOfDonor'],
  };

  const fields = ratingFieldsByRole[role] || [];
  const deliveries = await Delivery.find({
    [role]: userId,
    $or: fields.length ? fields.map((f) => ({ [`${f}.score`]: { $exists: true } })) : [{ _id: null }],
  })
    .select(fields.join(' ') + ' createdAt')
    .lean();

  const ratings = [];
  for (const d of deliveries) {
    for (const f of fields) {
      if (d[f]?.score != null) {
        ratings.push({ deliveryId: d._id, field: f, score: d[f].score, feedback: d[f].feedback, ratedAt: d[f].ratedAt });
      }
    }
  }

  const scores = ratings.map((r) => r.score);
  const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  scores.forEach((s) => { breakdown[s] = (breakdown[s] || 0) + 1; });
  const averageScore = scores.length
    ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
    : null;

  res.json({
    success: true,
    data: {
      user: { id: targetUser._id, name: targetUser.name, role },
      ratings,
      averageScore,
      totalRatings: ratings.length,
      breakdown,
    },
  });
});
