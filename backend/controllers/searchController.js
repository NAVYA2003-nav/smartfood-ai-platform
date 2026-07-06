// Mount in app.js: app.use('/api/search', searchRoutes)
const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const User = require('../models/User');
const Donation = require('../models/Donation');
const Delivery = require('../models/Delivery');
const { ApiError } = require('../middleware/errorHandler');

/**
 * GET /api/search?q=&type=all|user|donation|delivery&limit=20&page=1
 * Role-scoped cross-collection search.
 */
exports.globalSearch = asyncHandler(async (req, res) => {
  const { q = '', type = 'all' } = req.query;
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);
  const page  = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const skip  = (page - 1) * limit;

  if (!q || q.trim().length < 2) {
    throw new ApiError(400, 'Search query must be at least 2 characters');
  }

  const regex  = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const role   = req.user.role;
  const userId = req.user._id;

  const searchTypes = type === 'all'
    ? ['user', 'donation', 'delivery']
    : [type];

  const results = {};
  let total = 0;
  const perType = Math.ceil(limit / searchTypes.length);

  // ── Users ────────────────────────────────────────────────────────────────
  if (searchTypes.includes('user') && (role === 'admin')) {
    const userFilter = {
      $or: [
        { name: regex },
        { email: regex },
        { 'ngoProfile.organizationName': regex },
        { 'donorProfile.organizationName': regex },
        { 'location.city': regex },
      ],
    };
    const [users, userCount] = await Promise.all([
      User.find(userFilter)
        .select('name email role avatar location.city approvalStatus isActive createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(perType)
        .lean(),
      User.countDocuments(userFilter),
    ]);
    results.users = users;
    total += userCount;
  }

  // NGOs and volunteers can search for other approved users by name
  if (searchTypes.includes('user') && (role === 'ngo' || role === 'volunteer')) {
    const userFilter = {
      role: { $in: ['ngo', 'volunteer', 'donor'] },
      approvalStatus: { $in: ['approved', 'not_required'] },
      $or: [{ name: regex }, { 'ngoProfile.organizationName': regex }],
    };
    const [users, userCount] = await Promise.all([
      User.find(userFilter)
        .select('name role avatar volunteerProfile.rating ngoProfile.organizationName ngoProfile.rating')
        .limit(perType)
        .lean(),
      User.countDocuments(userFilter),
    ]);
    results.users = users;
    total += userCount;
  }

  // ── Donations ─────────────────────────────────────────────────────────────
  if (searchTypes.includes('donation')) {
    let donationFilter = {
      $or: [
        { foodName: regex },
        { category: regex },
        { status: regex },
        { description: regex },
        { 'pickupLocation.city': regex },
        { 'pickupLocation.address': regex },
      ],
    };

    // Scope by role
    if (role === 'donor') {
      donationFilter.donor = userId;
    } else if (role === 'ngo') {
      donationFilter = {
        ...donationFilter,
        $or: donationFilter.$or,
        $and: [
          { status: { $in: ['pending', 'ngo_assigned', 'volunteer_assigned', 'picked_up', 'in_transit', 'delivered'] } },
        ],
      };
    } else if (role === 'volunteer') {
      donationFilter.assignedVolunteer = userId;
    }

    const [donations, donationCount] = await Promise.all([
      Donation.find(donationFilter)
        .select('foodName category status estimatedMeals expiryTime pickupLocation.city pickupLocation.address createdAt')
        .populate('donor', 'name')
        .populate('assignedNgo', 'name ngoProfile.organizationName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(perType)
        .lean(),
      Donation.countDocuments(donationFilter),
    ]);
    results.donations = donations;
    total += donationCount;
  }

  // ── Deliveries ────────────────────────────────────────────────────────────
  if (searchTypes.includes('delivery')) {
    let deliveryFilter = { status: regex };

    if (role === 'volunteer') {
      deliveryFilter.volunteer = userId;
    } else if (role === 'ngo') {
      deliveryFilter.ngo = userId;
    } else if (role === 'donor') {
      deliveryFilter.donor = userId;
    }

    const [deliveries, deliveryCount] = await Promise.all([
      Delivery.find(deliveryFilter)
        .select('status createdAt pickupLocation.city dropoffLocation.city')
        .populate('donation', 'foodName estimatedMeals')
        .populate('volunteer', 'name')
        .populate('ngo', 'name ngoProfile.organizationName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(perType)
        .lean(),
      Delivery.countDocuments(deliveryFilter),
    ]);
    results.deliveries = deliveries;
    total += deliveryCount;
  }

  // QR token search (admin only)
  if (q.length === 40 && /^[0-9a-f]+$/.test(q) && role === 'admin') {
    const donation = await Donation.findOne({ 'qrCode.token': q })
      .select('foodName status qrCode qrScanHistory donor')
      .populate('donor', 'name')
      .lean();
    if (donation) {
      results.qrMatch = donation;
      total += 1;
    }
  }

  res.json({
    success: true,
    data: {
      query: q,
      type,
      page,
      limit,
      total,
      results,
    },
  });
});
