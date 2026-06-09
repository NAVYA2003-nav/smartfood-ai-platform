const asyncHandler = require('express-async-handler');

const Donation = require('../models/Donation');
const Notification = require('../models/Notification');
const { ApiError } = require('../middleware/errorHandler');
const { filesToImagePayload } = require('../middleware/upload');

const PAGE_SIZE = 10;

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
    },
  });

  req.user.donorProfile.totalDonations += 1;
  req.user.donorProfile.mealsSaved += donation.estimatedMeals;
  req.user.donorProfile.impactScore += Math.round(donation.estimatedMeals * 1.5);
  await req.user.save({ validateBeforeSave: false });

  await Notification.create({
    recipient: req.user._id,
    type: 'new_donation',
    title: 'Donation submitted',
    message: `Your donation "${donation.foodName}" is live and waiting to be matched with an NGO.`,
    relatedDonation: donation._id,
    priority: 'normal',
  });

  const io = req.app.get('io');
  if (io) io.emit('donation:new', { donationId: donation._id, donor: req.user._id });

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

  res.json({
    success: true,
    message: 'Donation stats fetched successfully',
    data: {
      totals: totals[0] || { totalDonations: 0, totalMealsSaved: 0, totalQuantity: 0 },
      byStatus,
      byCategory,
      monthly,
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
