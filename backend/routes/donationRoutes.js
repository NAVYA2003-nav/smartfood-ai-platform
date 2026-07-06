const express = require('express');
const { body, param, query } = require('express-validator');

const {
  createDonation,
  getMyDonations,
  getDonationById,
  cancelDonation,
  getDonationStats,
} = require('../controllers/donationController');
const { protect, authorize } = require('../middleware/auth');
const { uploadDonationImages } = require('../middleware/upload');
const validate = require('../middleware/validate');
const { FOOD_CATEGORIES, FOOD_TYPES, ALL_STATUSES } = require('../models/Donation');

const router = express.Router();

router.use(protect, authorize('donor'));

router.post(
  '/',
  uploadDonationImages,
  validate([
    body('foodName').trim().notEmpty().withMessage('Food name is required').isLength({ max: 120 }),
    body('quantityValue').isFloat({ min: 0.1 }).withMessage('Quantity must be greater than 0'),
    body('quantityUnit').isIn(['kg', 'plates', 'packets', 'liters', 'servings']).withMessage('Invalid quantity unit'),
    body('estimatedMeals').optional({ checkFalsy: true }).isInt({ min: 0 }).withMessage('Estimated meals must be a positive number'),
    body('category').isIn(FOOD_CATEGORIES).withMessage('Invalid food category'),
    body('foodType').isIn(FOOD_TYPES).withMessage('Invalid food type'),
    body('description').optional({ checkFalsy: true }).isLength({ max: 1000 }),
    body('notes').optional({ checkFalsy: true }).isLength({ max: 500 }),
    body('expiryTime').isISO8601().withMessage('A valid expiry date/time is required').custom((val) => {
      if (new Date(val) <= new Date()) throw new Error('Expiry time must be in the future');
      return true;
    }),
    body('pickupLat').isFloat({ min: -90, max: 90 }).withMessage('A valid pickup latitude is required'),
    body('pickupLng').isFloat({ min: -180, max: 180 }).withMessage('A valid pickup longitude is required'),
    body('pickupAddress').trim().notEmpty().withMessage('Pickup address is required'),
  ]),
  createDonation
);

router.get(
  '/',
  validate([
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 50 }),
    query('status').optional().isIn(ALL_STATUSES),
    query('category').optional().isIn(FOOD_CATEGORIES),
    query('search').optional().trim().isLength({ max: 120 }),
    query('dateFrom').optional().isISO8601(),
    query('dateTo').optional().isISO8601(),
  ]),
  getMyDonations
);

router.get('/stats', getDonationStats);

router.get('/:id', validate([param('id').isMongoId().withMessage('Invalid donation id')]), getDonationById);

router.patch(
  '/:id/cancel',
  validate([
    param('id').isMongoId().withMessage('Invalid donation id'),
    body('reason').optional({ checkFalsy: true }).trim().isLength({ max: 300 }),
  ]),
  cancelDonation
);

module.exports = router;
