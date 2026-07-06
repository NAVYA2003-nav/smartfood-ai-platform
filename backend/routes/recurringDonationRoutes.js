// Mount in app.js: app.use('/api/donation-schedules', recurringDonationRoutes)
const express = require('express');
const { body, param, query } = require('express-validator');
const {
  createSchedule,
  listSchedules,
  getSchedule,
  updateSchedule,
  pauseSchedule,
  resumeSchedule,
  deleteSchedule,
} = require('../controllers/recurringDonationController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { FOOD_CATEGORIES, FOOD_TYPES } = require('../models/Donation');
const { FREQUENCIES } = require('../models/RecurringDonationSchedule');

const router = express.Router();

router.use(protect, authorize('donor'));

const timeOfDayRule = body('timeOfDay').matches(/^([01]\d|2[0-3]):([0-5]\d)$/).withMessage('timeOfDay must be HH:mm');

router.post(
  '/',
  validate([
    body('foodName').trim().notEmpty().withMessage('Food name is required').isLength({ max: 120 }),
    body('quantityValue').isFloat({ min: 0.1 }).withMessage('Quantity must be greater than 0'),
    body('quantityUnit').isIn(['kg', 'plates', 'packets', 'liters', 'servings']).withMessage('Invalid quantity unit'),
    body('category').isIn(FOOD_CATEGORIES).withMessage('Invalid food category'),
    body('foodType').isIn(FOOD_TYPES).withMessage('Invalid food type'),
    body('pickupLat').isFloat({ min: -90, max: 90 }),
    body('pickupLng').isFloat({ min: -180, max: 180 }),
    body('pickupAddress').trim().notEmpty().withMessage('Pickup address is required'),
    body('frequency').isIn(FREQUENCIES).withMessage('Invalid frequency'),
    timeOfDayRule,
    body('daysOfWeek').if(body('frequency').equals('weekly')).isArray({ min: 1 }).withMessage('Select at least one day of the week'),
    body('dayOfMonth').if(body('frequency').equals('monthly')).isInt({ min: 1, max: 28 }),
    body('intervalDays').if(body('frequency').equals('custom')).isInt({ min: 1 }),
    body('reminderMinutesBefore').optional().isInt({ min: 5, max: 1440 }),
  ]),
  createSchedule
);

router.get('/', validate([query('isActive').optional().isBoolean()]), listSchedules);

router.get('/:id', validate([param('id').isMongoId()]), getSchedule);

router.patch('/:id', validate([param('id').isMongoId()]), updateSchedule);

router.patch('/:id/pause', validate([param('id').isMongoId()]), pauseSchedule);

router.patch('/:id/resume', validate([param('id').isMongoId()]), resumeSchedule);

router.delete('/:id', validate([param('id').isMongoId()]), deleteSchedule);

module.exports = router;
