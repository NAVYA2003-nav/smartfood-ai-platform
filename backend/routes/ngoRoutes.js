const express = require('express');
const { body, param, query } = require('express-validator');

const {
  getDashboard,
  getAvailableFood,
  getRecommendations,
  acceptDonation,
  getRequests,
  getRequestById,
  getNearbyVolunteers,
  assignVolunteer,
  getAnalytics,
  getHeatmap,
} = require('../controllers/ngoController');
const { protect, authorize, requireApproved } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { FOOD_CATEGORIES, FOOD_TYPES, ALL_STATUSES } = require('../models/Donation');

const router = express.Router();

// All NGO routes require an authenticated, admin-approved NGO account —
// matches the "only approved NGOs" requirement for location-based matching.
router.use(protect, authorize('ngo'), requireApproved);

router.get('/dashboard', getDashboard);

router.get(
  '/available-food',
  validate([
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 50 }),
    query('maxDistance').optional().isInt({ min: 1, max: 200 }),
    query('category').optional().isIn(FOOD_CATEGORIES),
    query('foodType').optional().isIn(FOOD_TYPES),
  ]),
  getAvailableFood
);

router.get(
  '/recommendations',
  validate([query('limit').optional().isInt({ min: 1, max: 20 })]),
  getRecommendations
);

router.post(
  '/donations/:id/accept',
  validate([param('id').isMongoId().withMessage('Invalid donation id')]),
  acceptDonation
);

router.get(
  '/requests',
  validate([
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 50 }),
    query('status').optional().isIn(ALL_STATUSES),
    query('category').optional().isIn(FOOD_CATEGORIES),
    query('search').optional().isString().isLength({ max: 100 }),
  ]),
  getRequests
);

router.get('/requests/:id', validate([param('id').isMongoId().withMessage('Invalid request id')]), getRequestById);

router.get(
  '/volunteers',
  validate([
    query('donationId').optional().isMongoId(),
    query('radius').optional().isInt({ min: 1, max: 100 }),
  ]),
  getNearbyVolunteers
);

router.post(
  '/requests/:id/assign-volunteer',
  validate([
    param('id').isMongoId().withMessage('Invalid request id'),
    body('volunteerId').isMongoId().withMessage('A valid volunteer id is required'),
  ]),
  assignVolunteer
);

router.get('/analytics', getAnalytics);

router.get('/heatmap', getHeatmap);

module.exports = router;
