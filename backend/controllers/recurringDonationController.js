// Mount in app.js: app.use('/api/donation-schedules', recurringDonationRoutes)
const asyncHandler = require('express-async-handler');
const RecurringDonationSchedule = require('../models/RecurringDonationSchedule');
const { ApiError } = require('../middleware/errorHandler');

const estimateMealsFromQuantity = ({ value, unit }) => {
  const multiplier = { kg: 2.5, plates: 1, packets: 1, liters: 2, servings: 1 }[unit] ?? 1;
  return Math.max(0, Math.round(value * multiplier));
};

// @desc   Create a recurring donation schedule
// @route  POST /api/donation-schedules
const createSchedule = asyncHandler(async (req, res) => {
  const {
    foodName, quantityValue, quantityUnit, estimatedMeals, category, foodType, notes,
    pickupLat, pickupLng, pickupAddress, pickupCity, pickupState, pickupPincode, pickupCountry,
    frequency, timeOfDay, daysOfWeek, dayOfMonth, intervalDays,
    preferredNgo, reminderEnabled, reminderMinutesBefore,
  } = req.body;

  const quantity = { value: Number(quantityValue), unit: quantityUnit };

  const schedule = new RecurringDonationSchedule({
    donor: req.user._id,
    foodName,
    quantity,
    estimatedMeals: estimatedMeals ? Number(estimatedMeals) : estimateMealsFromQuantity(quantity),
    category,
    foodType,
    notes,
    pickupLocation: {
      type: 'Point',
      coordinates: [Number(pickupLng), Number(pickupLat)],
      address: pickupAddress,
      city: pickupCity || '',
      state: pickupState || '',
      pincode: pickupPincode || '',
      country: pickupCountry || '',
    },
    frequency,
    timeOfDay,
    daysOfWeek: frequency === 'weekly' ? daysOfWeek : undefined,
    dayOfMonth: frequency === 'monthly' ? dayOfMonth : undefined,
    intervalDays: frequency === 'custom' ? intervalDays : undefined,
    preferredNgo: preferredNgo || null,
    reminderEnabled: reminderEnabled !== undefined ? !!reminderEnabled : true,
    reminderMinutesBefore: reminderMinutesBefore ? Number(reminderMinutesBefore) : 60,
  });

  schedule.nextRunAt = schedule.computeNextRunAt(new Date());
  await schedule.save();

  res.status(201).json({ success: true, message: 'Recurring donation scheduled successfully', data: { schedule } });
});

// @desc   List the donor's recurring donation schedules
// @route  GET /api/donation-schedules
const listSchedules = asyncHandler(async (req, res) => {
  const filter = { donor: req.user._id };
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';

  const schedules = await RecurringDonationSchedule.find(filter)
    .sort({ nextRunAt: 1 })
    .populate('preferredNgo', 'name ngoProfile.organizationName');

  res.json({ success: true, message: 'Schedules fetched successfully', data: { schedules } });
});

// @desc   Get one schedule
// @route  GET /api/donation-schedules/:id
const getSchedule = asyncHandler(async (req, res) => {
  const schedule = await RecurringDonationSchedule.findOne({ _id: req.params.id, donor: req.user._id });
  if (!schedule) throw new ApiError(404, 'Schedule not found');
  res.json({ success: true, message: 'Schedule fetched successfully', data: { schedule } });
});

const EDITABLE_FIELDS = [
  'foodName', 'notes', 'frequency', 'timeOfDay', 'daysOfWeek', 'dayOfMonth', 'intervalDays',
  'preferredNgo', 'reminderEnabled', 'reminderMinutesBefore',
];

// @desc   Update a schedule (recomputes nextRunAt if the recurrence rule changed)
// @route  PATCH /api/donation-schedules/:id
const updateSchedule = asyncHandler(async (req, res) => {
  const schedule = await RecurringDonationSchedule.findOne({ _id: req.params.id, donor: req.user._id });
  if (!schedule) throw new ApiError(404, 'Schedule not found');

  let recurrenceChanged = false;
  EDITABLE_FIELDS.forEach((field) => {
    if (req.body[field] !== undefined) {
      schedule[field] = req.body[field];
      if (['frequency', 'timeOfDay', 'daysOfWeek', 'dayOfMonth', 'intervalDays'].includes(field)) recurrenceChanged = true;
    }
  });

  if (req.body.quantityValue !== undefined || req.body.quantityUnit !== undefined) {
    schedule.quantity = {
      value: req.body.quantityValue !== undefined ? Number(req.body.quantityValue) : schedule.quantity.value,
      unit: req.body.quantityUnit || schedule.quantity.unit,
    };
  }

  if (recurrenceChanged) schedule.nextRunAt = schedule.computeNextRunAt(new Date());

  await schedule.save();
  res.json({ success: true, message: 'Schedule updated successfully', data: { schedule } });
});

// @desc   Pause a schedule
// @route  PATCH /api/donation-schedules/:id/pause
const pauseSchedule = asyncHandler(async (req, res) => {
  const schedule = await RecurringDonationSchedule.findOneAndUpdate(
    { _id: req.params.id, donor: req.user._id },
    { isActive: false },
    { new: true }
  );
  if (!schedule) throw new ApiError(404, 'Schedule not found');
  res.json({ success: true, message: 'Schedule paused', data: { schedule } });
});

// @desc   Resume a paused schedule
// @route  PATCH /api/donation-schedules/:id/resume
const resumeSchedule = asyncHandler(async (req, res) => {
  const schedule = await RecurringDonationSchedule.findOne({ _id: req.params.id, donor: req.user._id });
  if (!schedule) throw new ApiError(404, 'Schedule not found');

  schedule.isActive = true;
  schedule.nextRunAt = schedule.computeNextRunAt(new Date());
  await schedule.save();

  res.json({ success: true, message: 'Schedule resumed', data: { schedule } });
});

// @desc   Delete a schedule
// @route  DELETE /api/donation-schedules/:id
const deleteSchedule = asyncHandler(async (req, res) => {
  const schedule = await RecurringDonationSchedule.findOneAndDelete({ _id: req.params.id, donor: req.user._id });
  if (!schedule) throw new ApiError(404, 'Schedule not found');
  res.json({ success: true, message: 'Schedule deleted' });
});

module.exports = {
  createSchedule,
  listSchedules,
  getSchedule,
  updateSchedule,
  pauseSchedule,
  resumeSchedule,
  deleteSchedule,
};
