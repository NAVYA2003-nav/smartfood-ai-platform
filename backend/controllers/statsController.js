const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Delivery = require('../models/Delivery');

// GET /api/stats  — public, cached for 5 minutes
let _cache = null;
let _cacheAt = 0;
const CACHE_TTL = 5 * 60 * 1000;

// GET /api/stats/activity — last 24 h of platform events, public
exports.getRecentActivity = asyncHandler(async (req, res) => {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [recentDonations, recentDeliveries, recentAcceptances] = await Promise.all([
    Donation.find({ createdAt: { $gte: since } })
      .sort({ createdAt: -1 })
      .limit(6)
      .select('foodName estimatedMeals category createdAt')
      .lean(),
    Delivery.find({ 'timestamps_.deliveredAt': { $gte: since } })
      .sort({ 'timestamps_.deliveredAt': -1 })
      .limit(4)
      .populate('donation', 'foodName estimatedMeals')
      .select('timestamps_ status')
      .lean(),
    Donation.find({ status: 'ngo_assigned', updatedAt: { $gte: since } })
      .sort({ updatedAt: -1 })
      .limit(4)
      .populate('assignedNgo', 'ngoProfile.organizationName name')
      .select('foodName estimatedMeals updatedAt assignedNgo')
      .lean(),
  ]);

  const events = [];

  recentDonations.forEach((d) => {
    events.push({
      id: `donation-new-${d._id}`,
      eventName: 'donation:new',
      title: 'New donation posted',
      detail: `${d.foodName}${d.estimatedMeals ? ` · ~${d.estimatedMeals} meals` : ''}`,
      timestamp: d.createdAt,
    });
  });

  recentDeliveries.forEach((d) => {
    events.push({
      id: `delivery-completed-${d._id}`,
      eventName: 'delivery:completed',
      title: 'Delivery completed',
      detail: d.donation?.foodName || 'Food delivered to NGO',
      timestamp: d.timestamps_?.deliveredAt || new Date(),
    });
  });

  recentAcceptances.forEach((d) => {
    const ngoName = d.assignedNgo?.ngoProfile?.organizationName || d.assignedNgo?.name || 'An NGO';
    events.push({
      id: `donation-accepted-${d._id}`,
      eventName: 'donation:accepted',
      title: 'NGO accepted donation',
      detail: `${ngoName} claimed "${d.foodName}"`,
      timestamp: d.updatedAt,
    });
  });

  events.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  const sorted = events.slice(0, 10);

  // In development, if nothing happened recently return illustrative sample events
  const isDev = process.env.NODE_ENV !== 'production';
  if (sorted.length === 0 && isDev) {
    const now = Date.now();
    sorted.push(
      { id: 'sample-1', eventName: 'donation:new',       title: 'New donation posted',      detail: 'Idli & Sambar · ~80 meals',          timestamp: new Date(now - 3 * 60 * 1000) },
      { id: 'sample-2', eventName: 'delivery:assigned',  title: 'Volunteer assigned',        detail: 'Ravi is heading to pick up Biryani',  timestamp: new Date(now - 7 * 60 * 1000) },
      { id: 'sample-3', eventName: 'delivery:completed', title: 'Delivery completed',        detail: 'Dal Tadka delivered to Asha NGO',     timestamp: new Date(now - 15 * 60 * 1000) },
      { id: 'sample-4', eventName: 'donation:accepted',  title: 'NGO accepted donation',     detail: 'Sunrise Foundation claimed Chapati',  timestamp: new Date(now - 22 * 60 * 1000) },
      { id: 'sample-5', eventName: 'donation:new',       title: 'New donation posted',       detail: 'Mixed Veg Curry · ~50 meals',         timestamp: new Date(now - 35 * 60 * 1000) },
      { id: 'sample-6', eventName: 'delivery:completed', title: 'Delivery completed',        detail: 'Poha delivered to Hope Shelter',      timestamp: new Date(now - 48 * 60 * 1000) },
    );
  }

  res.json({ success: true, data: { events: sorted } });
});

exports.getPlatformStats = asyncHandler(async (_req, res) => {
  if (_cache && Date.now() - _cacheAt < CACHE_TTL) {
    return res.json({ success: true, data: _cache });
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    totalDonors,
    totalNGOs,
    totalVolunteers,
    totalDonations,
    deliveredCount,
    mealsSavedAgg,
    mealsServedTodayAgg,
    topCategoriesAgg,
    activeNgos,
  ] = await Promise.all([
    User.countDocuments({ role: 'donor', isActive: true }),
    User.countDocuments({ role: 'ngo', isActive: true }),
    User.countDocuments({ role: 'volunteer', isActive: true }),
    Donation.countDocuments(),
    Delivery.countDocuments({ status: 'delivered' }),
    Donation.aggregate([
      { $match: { status: 'delivered' } },
      {
        $group: {
          _id: null,
          meals: { $sum: '$estimatedMeals' },
          kgDirect: {
            $sum: { $cond: [{ $eq: ['$quantity.unit', 'kg'] }, '$quantity.value', 0] },
          },
          mealsNonKg: {
            $sum: { $cond: [{ $ne: ['$quantity.unit', 'kg'] }, '$estimatedMeals', 0] },
          },
        },
      },
    ]),
    Delivery.aggregate([
      { $match: { status: 'delivered', 'timestamps_.deliveredAt': { $gte: startOfToday } } },
      { $lookup: { from: 'donations', localField: 'donation', foreignField: '_id', as: 'donation' } },
      { $unwind: '$donation' },
      { $group: { _id: null, meals: { $sum: '$donation.estimatedMeals' } } },
    ]),
    Donation.aggregate([
      { $match: { status: 'delivered' } },
      { $group: { _id: '$category', meals: { $sum: '$estimatedMeals' }, count: { $sum: 1 } } },
      { $sort: { meals: -1 } },
      { $limit: 5 },
    ]),
    User.find({ role: 'ngo', isActive: true, approvalStatus: 'approved' })
      .sort({ 'ngoProfile.mealsDistributed': -1 })
      .limit(8)
      .select('ngoProfile.organizationName name')
      .lean(),
  ]);

  const agg = mealsSavedAgg[0] || { meals: 0, kgDirect: 0, mealsNonKg: 0 };
  const foodSavedKg = Math.round((agg.kgDirect || 0) + (agg.mealsNonKg || 0) * 0.35);
  const totalMeals = agg.meals || totalDonations * 12;

  // Environmental impact calculations (evidence-based estimates)
  // CO₂: ~0.5 kg prevented per meal (food production + transport + decomposition)
  // Water: ~200 L saved per meal (food production water footprint)
  // Family: average 4 members
  // People helped: direct beneficiaries (meals served)
  const co2Prevented = Math.round(totalMeals * 0.5 * 10) / 10;   // kg, 1 decimal
  const waterSaved   = Math.round(totalMeals * 200);               // litres
  const familiesHelped = Math.round(totalMeals / 4);
  const peopleHelped   = totalMeals;
  const foodWasteKg    = foodSavedKg || Math.round(totalDonations * 2.5);

  _cache = {
    totalDonors,
    totalNGOs,
    totalVolunteers,
    totalDonations,
    deliveredDonations: deliveredCount,
    mealsSaved: totalMeals,
    foodSavedKg: foodWasteKg,
    mealsServedToday: mealsServedTodayAgg[0]?.meals || 0,
    topCategories: topCategoriesAgg.map((c) => ({ category: c._id, meals: c.meals, count: c.count })),
    activeNgoNames: activeNgos.map((n) => n.ngoProfile?.organizationName || n.name),
    // Phase 2: environmental impact
    co2Prevented,
    waterSaved,
    familiesHelped,
    peopleHelped,
    foodWasteKg,
  };
  _cacheAt = Date.now();

  res.json({ success: true, data: _cache });
});

// GET /api/stats/timeline?period=monthly|yearly
exports.getActivityTimeline = asyncHandler(async (req, res) => {
  const period = req.query.period === 'yearly' ? 'yearly' : 'monthly';
  const now = new Date();

  let groupId, buckets, matchFrom;

  if (period === 'monthly') {
    // Last 12 months
    matchFrom = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    groupId = { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } };
    buckets = 12;
  } else {
    // Last 5 years
    matchFrom = new Date(now.getFullYear() - 4, 0, 1);
    groupId = { year: { $year: '$createdAt' } };
    buckets = 5;
  }

  const [donationAgg, volunteerAgg, ngoAgg] = await Promise.all([
    Donation.aggregate([
      { $match: { createdAt: { $gte: matchFrom }, status: { $nin: ['cancelled', 'expired'] } } },
      {
        $group: {
          _id: groupId,
          donations: { $sum: 1 },
          meals: { $sum: '$estimatedMeals' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    User.aggregate([
      { $match: { role: 'volunteer', createdAt: { $gte: matchFrom } } },
      { $group: { _id: groupId, volunteers: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    User.aggregate([
      { $match: { role: 'ngo', createdAt: { $gte: matchFrom } } },
      { $group: { _id: groupId, ngos: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
  ]);

  // Build a complete array of buckets (fill gaps with 0)
  const timeline = [];
  for (let i = buckets - 1; i >= 0; i--) {
    const d = period === 'monthly'
      ? new Date(now.getFullYear(), now.getMonth() - i, 1)
      : new Date(now.getFullYear() - i, 0, 1);

    const key = period === 'monthly'
      ? { year: d.getFullYear(), month: d.getMonth() + 1 }
      : { year: d.getFullYear() };

    const dAgg = donationAgg.find((a) =>
      a._id.year === key.year && (period === 'yearly' || a._id.month === key.month)
    );
    const vAgg = volunteerAgg.find((a) =>
      a._id.year === key.year && (period === 'yearly' || a._id.month === key.month)
    );
    const nAgg = ngoAgg.find((a) =>
      a._id.year === key.year && (period === 'yearly' || a._id.month === key.month)
    );

    const label = period === 'monthly'
      ? d.toLocaleString('en', { month: 'short', year: '2-digit' })
      : String(d.getFullYear());

    timeline.push({
      period: label,
      donations: dAgg?.donations || 0,
      meals: dAgg?.meals || 0,
      volunteers: vAgg?.volunteers || 0,
      ngos: nAgg?.ngos || 0,
    });
  }

  res.json({ success: true, data: { period, timeline } });
});
