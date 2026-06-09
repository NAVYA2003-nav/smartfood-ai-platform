const asyncHandler = require('express-async-handler');

const Notification = require('../models/Notification');
const { ApiError } = require('../middleware/errorHandler');

const PAGE_SIZE = 15;

// @desc   List the authenticated user's notifications (paginated)
// @route  GET /api/notifications
const getNotifications = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || PAGE_SIZE);

  const filter = { recipient: req.user._id };
  if (req.query.unreadOnly === 'true') filter.isRead = false;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: req.user._id, isRead: false }),
  ]);

  res.json({
    success: true,
    message: 'Notifications fetched successfully',
    data: {
      notifications,
      unreadCount,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    },
  });
});

// @desc   Mark a single notification as read
// @route  PATCH /api/notifications/:id/read
const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({ _id: req.params.id, recipient: req.user._id });
  if (!notification) throw new ApiError(404, 'Notification not found');

  if (!notification.isRead) {
    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();
  }

  res.json({ success: true, message: 'Notification marked as read', data: { notification } });
});

// @desc   Mark all of the user's notifications as read
// @route  PATCH /api/notifications/read-all
const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipient: req.user._id, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  res.json({ success: true, message: 'All notifications marked as read' });
});

module.exports = { getNotifications, markNotificationRead, markAllNotificationsRead };
