const crypto = require('crypto');
const asyncHandler = require('express-async-handler');
// npm install qrcode
const qrcode = require('qrcode');

const Donation = require('../models/Donation');
const Notification = require('../models/Notification');
const { ApiError } = require('../middleware/errorHandler');
const { filesToImagePayload } = require('../middleware/upload');
const { checkAndAwardBadges } = require('./rewardsController');

const PAGE_SIZE = 10;

// Environmental-impact estimates per meal rescued (industry-average figures used
// for donor-facing impact framing — not a precise LCA measurement).
const CO2_KG_PER_MEAL = 2.5; // avoided landfill methane + production emissions
const WATER_LITERS_PER_MEAL = 1000; // avoided production water footprint

// A rough fallback so the dashboard always has a meaningful number to show,
// even when the donor doesn't provide an estimate (≈ 0.4kg per serving).
const estimateMealsFromQuantity = ({ value, unit }) => {
  const multiplier = { kg: 2.5, plates: 1, packets: 1, liters: 2, servings: 1 }[unit] ?? 1;
  return Math.max(0, Math.round(value * multiplier));
};

// @desc   Create a new food donation (donor)
// @route  POST /api/donations
const createDonation = asyncHandler(async (req, res) => {
  const {
    foodName,
    quantityValue,
    quantityUnit,
    estimatedMeals,
    category,
    foodType,
    description,
    notes,
    expiryTime,
    pickupLat,
    pickupLng,
    pickupAddress,
    pickupCity,
    pickupState,
    pickupPincode,
    pickupCountry,
  } = req.body;

  const quantity = { value: Number(quantityValue), unit: quantityUnit };

  const donation = await Donation.create({
    donor: req.user._id,
    foodName,
    quantity,
    estimatedMeals: estimatedMeals ? Number(estimatedMeals) : estimateMealsFromQuantity(quantity),
    category,
    foodType,
    description,
    notes,
    images: await filesToImagePayload(req.files),
    expiryTime,
    pickupLocation: {
      type: 'Point',
      coordinates: [Number(pickupLng), Number(pickupLat)],
      address: pickupAddress,
      city: pickupCity || '',
      state: pickupState || '',
      pincode: pickupPincode || '',
      country: pickupCountry || '',
    },
  });

  // Generate QR code for this donation
  try {
    const qrToken = crypto.randomBytes(20).toString('hex');
    const qrPayload = JSON.stringify({
      donationId: donation._id.toString(),
      token: qrToken,
      foodName: donation.foodName,
      createdAt: new Date().toISOString(),
    });
    const qrDataUrl = await qrcode.toDataURL(qrPayload, {
      width: 300,
      margin: 2,
      color: { dark: '#000000', light: '#ffffff' },
    });
    donation.qrCode = { token: qrToken, dataUrl: qrDataUrl, generatedAt: new Date() };
    await donation.save();
  } catch (qrErr) {
    // QR generation failure is non-fatal — donation is already created
    console.error('QR generation failed:', qrErr.message);
  }

  req.user.donorProfile.totalDonations += 1;
  req.user.donorProfile.mealsSaved += donation.estimatedMeals;
  req.user.donorProfile.impactScore += Math.round(donation.estimatedMeals * 1.5);
  await req.user.save({ validateBeforeSave: false });

  const io = req.app.get('io');

  // Check and award any newly unlocked badges (non-fatal)
  await checkAndAwardBadges(req.user._id, 'donor', io).catch(() => {});

  await Notification.create({
    recipient: req.user._id,
    type: 'new_donation',
    title: 'Donation submitted',
    message: `Your donation "${donation.foodName}" is live and waiting to be matched with an NGO.`,
    templateKey: 'donationSubmitted',
    data: { foodName: donation.foodName },
    relatedDonation: donation._id,
    priority: 'normal',
  });

  if (io) {
    io.emit('donation:new', { donationId: donation._id, donor: req.user._id });
    // Nudges landing-page/live-impact counters (total donations, active donors)
    // and the leaderboard (donor rank) to refetch instead of sitting frozen.
    io.emit('stats:update', { reason: 'donation:new' });
    io.emit('leaderboard:update', { reason: 'donation:new' });
  }

  res.status(201).json({ success: true, message: 'Donation created successfully', data: { donation } });
});

// @desc   List the authenticated donor's donations (paginated, optionally filtered)
// @route  GET /api/donations
const getMyDonations = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || PAGE_SIZE);

  const filter = { donor: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.search) filter.foodName = { $regex: req.query.search.trim(), $options: 'i' };
  if (req.query.dateFrom || req.query.dateTo) {
    filter.createdAt = {};
    if (req.query.dateFrom) filter.createdAt.$gte = new Date(req.query.dateFrom);
    if (req.query.dateTo) filter.createdAt.$lte = new Date(req.query.dateTo);
  }

  const [donations, total] = await Promise.all([
    Donation.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Donation.countDocuments(filter),
  ]);

  res.json({
    success: true,
    message: 'Donations fetched successfully',
    data: {
      donations,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    },
  });
});

// @desc   Get a single donation (must belong to the requesting donor)
// @route  GET /api/donations/:id
const getDonationById = asyncHandler(async (req, res) => {
  const donation = await Donation.findOne({ _id: req.params.id, donor: req.user._id });
  if (!donation) throw new ApiError(404, 'Donation not found');

  res.json({ success: true, message: 'Donation fetched successfully', data: { donation } });
});

// @desc   Cancel a pending donation
// @route  PATCH /api/donations/:id/cancel
const cancelDonation = asyncHandler(async (req, res) => {
  const donation = await Donation.findOne({ _id: req.params.id, donor: req.user._id });
  if (!donation) throw new ApiError(404, 'Donation not found');

  if (donation.status !== 'pending') {
    throw new ApiError(400, `Cannot cancel a donation that is already '${donation.status}'`);
  }

  donation.status = 'cancelled';
  donation.cancelledReason = req.body.reason || 'Cancelled by donor';
  await donation.save();

  res.json({ success: true, message: 'Donation cancelled', data: { donation } });
});

// @desc   Aggregate stats for the donor's analytics page
// @route  GET /api/donations/stats
const getDonationStats = asyncHandler(async (req, res) => {
  const donorId = req.user._id;

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [totals, byStatus, byCategory, monthly] = await Promise.all([
    Donation.aggregate([
      { $match: { donor: donorId } },
      {
        $group: {
          _id: null,
          totalDonations: { $sum: 1 },
          totalMealsSaved: { $sum: '$estimatedMeals' },
          totalQuantity: { $sum: '$quantity.value' },
        },
      },
    ]),
    Donation.aggregate([
      { $match: { donor: donorId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
    Donation.aggregate([
      { $match: { donor: donorId } },
      { $group: { _id: '$category', count: { $sum: 1 }, meals: { $sum: '$estimatedMeals' } } },
      { $project: { _id: 0, category: '$_id', count: 1, meals: 1 } },
    ]),
    Donation.aggregate([
      { $match: { donor: donorId, createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          count: { $sum: 1 },
          meals: { $sum: '$estimatedMeals' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $project: { _id: 0, year: '$_id.year', month: '$_id.month', count: 1, meals: 1 } },
    ]),
  ]);

  const totalsResult = totals[0] || { totalDonations: 0, totalMealsSaved: 0, totalQuantity: 0 };
  totalsResult.co2SavedKg = Math.round(totalsResult.totalMealsSaved * CO2_KG_PER_MEAL);
  totalsResult.waterSavedLiters = Math.round(totalsResult.totalMealsSaved * WATER_LITERS_PER_MEAL);

  const monthlyWithImpact = monthly.map((m) => ({
    ...m,
    co2SavedKg: Math.round(m.meals * CO2_KG_PER_MEAL),
    waterSavedLiters: Math.round(m.meals * WATER_LITERS_PER_MEAL),
  }));

  res.json({
    success: true,
    message: 'Donation stats fetched successfully',
    data: {
      totals: totalsResult,
      byStatus,
      byCategory,
      monthly: monthlyWithImpact,
    },
  });
});

module.exports = {
  createDonation,
  getMyDonations,
  getDonationById,
  cancelDonation,
  getDonationStats,
};
