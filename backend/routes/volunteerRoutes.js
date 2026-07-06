const express = require('express');
const { body, param, query } = require('express-validator');

const {
  getDashboard,
  getDeliveries,
  getDeliveryById,
  acceptDelivery,
  updateDeliveryStatus,
  getHistory,
  getAnalytics,
} = require('../controllers/volunteerController');
const { protect, authorize, requireApproved } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect, authorize('volunteer'), requireApproved);

router.get('/dashboard', getDashboard);

router.get(
  '/deliveries',
  validate([
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 50 }),
    query('status').optional().isIn(['active', 'assigned', 'picked_up', 'on_the_way', 'delivered', 'cancelled']),
  ]),
  getDeliveries
);

router.get('/deliveries/:id', validate([param('id').isMongoId()]), getDeliveryById);

router.post('/deliveries/:id/accept', validate([param('id').isMongoId()]), acceptDelivery);

router.patch(
  '/deliveries/:id/status',
  validate([param('id').isMongoId(), body('status').isIn(['picked_up', 'on_the_way', 'delivered'])]),
  updateDeliveryStatus
);

router.get(
  '/history',
  validate([
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 50 }),
    query('status').optional().isIn(['delivered', 'cancelled']),
    query('dateFrom').optional().isISO8601(),
    query('dateTo').optional().isISO8601(),
  ]),
  getHistory
);

router.get('/analytics', getAnalytics);

module.exports = router;
