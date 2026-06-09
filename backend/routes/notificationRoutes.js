const express = require('express');
const { param, query } = require('express-validator');

const {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get(
  '/',
  validate([
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 50 }),
    query('unreadOnly').optional().isIn(['true', 'false']),
  ]),
  getNotifications
);

router.patch('/read-all', markAllNotificationsRead);

router.patch(
  '/:id/read',
  validate([param('id').isMongoId().withMessage('Invalid notification id')]),
  markNotificationRead
);

module.exports = router;
