const express = require('express');
const { body, param, query } = require('express-validator');

const {
  getOverview,
  getUsers,
  getUserById,
  updateUser,
  suspendUser,
  activateUser,
  changeUserRole,
  updateUserStatus,
  deleteUser,
  getNgos,
  approveNgo,
  rejectNgo,
  suspendNgo,
  verifyNgo,
  getVolunteers,
  trackVolunteer,
  getDonationsMonitor,
  getDeliveriesMonitor,
  updateDonationStatus,
  updateDeliveryStatus,
  getLiveMap,
  getPresence,
  getAnalytics,
  getAuditLogs,
  getSystemHealth,
  getErrorLogs,
  getErrorLogsSummary,
  exportReport,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { ROLES, APPROVAL_STATUSES } = require('../models/User');
const { ALL_STATUSES } = require('../models/Donation');
const { DELIVERY_STATUSES } = require('../models/Delivery');
const { AUDIT_ACTIONS, ENTITY_TYPES } = require('../models/AuditLog');
const { ROLE_STATUS_OPTIONS } = require('../utils/accountStatus');

const ALL_ACCOUNT_STATUSES = [...new Set(Object.values(ROLE_STATUS_OPTIONS).flat())];

const router = express.Router();

const idParam = param('id').isMongoId().withMessage('Invalid id');
const pageQuery = [query('page').optional().isInt({ min: 1 }), query('limit').optional().isInt({ min: 1, max: 100 })];

// Every admin route requires an authenticated, non-suspended admin account
router.use(protect, authorize('admin'));

// --- Overview Dashboard ---
router.get('/overview', getOverview);

// --- User Management ---
router.get(
  '/users',
  validate([...pageQuery, query('role').optional().isIn(ROLES), query('search').optional().isString().trim()]),
  getUsers
);
router.get('/users/:id', validate([idParam]), getUserById);
router.put('/users/:id', validate([idParam]), updateUser);
router.patch('/users/:id/suspend', validate([idParam, body('reason').optional().isString().isLength({ max: 300 })]), suspendUser);
router.patch('/users/:id/activate', validate([idParam]), activateUser);
router.patch('/users/:id/role', validate([idParam, body('role').isIn(ROLES)]), changeUserRole);
router.patch(
  '/users/:id/status',
  validate([idParam, body('status').isIn(ALL_ACCOUNT_STATUSES), body('reason').optional().isString().isLength({ max: 300 })]),
  updateUserStatus
);
router.delete('/users/:id', validate([idParam]), deleteUser);

// --- NGO Management ---
router.get(
  '/ngos',
  validate([...pageQuery, query('status').optional().isIn([...APPROVAL_STATUSES, 'suspended']), query('search').optional().isString().trim()]),
  getNgos
);
router.patch('/ngos/:id/approve', validate([idParam, body('note').optional().isString().isLength({ max: 300 })]), approveNgo);
router.patch('/ngos/:id/reject', validate([idParam, body('note').optional().isString().isLength({ max: 300 })]), rejectNgo);
router.patch('/ngos/:id/suspend', validate([idParam, body('reason').optional().isString().isLength({ max: 300 })]), suspendNgo);
router.patch('/ngos/:id/verify', validate([idParam]), verifyNgo);

// --- Volunteer Management ---
router.get(
  '/volunteers',
  validate([...pageQuery, query('status').optional().isIn([...APPROVAL_STATUSES, 'suspended']), query('search').optional().isString().trim()]),
  getVolunteers
);
router.get('/volunteers/:id/track', validate([idParam]), trackVolunteer);

// --- Donation & Delivery Monitoring ---
router.get(
  '/donations',
  validate([...pageQuery, query('status').optional().isIn(ALL_STATUSES), query('search').optional().isString().trim()]),
  getDonationsMonitor
);
router.get(
  '/deliveries',
  validate([
    ...pageQuery,
    query('status').optional().isIn([...DELIVERY_STATUSES, 'active']),
    query('search').optional().isString().trim(),
  ]),
  getDeliveriesMonitor
);
router.patch(
  '/donations/:id/status',
  validate([idParam, body('status').isIn(ALL_STATUSES), body('note').optional().isString().isLength({ max: 300 })]),
  updateDonationStatus
);
router.patch(
  '/deliveries/:id/status',
  validate([idParam, body('status').isIn(DELIVERY_STATUSES), body('note').optional().isString().isLength({ max: 300 })]),
  updateDeliveryStatus
);

// --- Live Map Center ---
router.get('/live-map', getLiveMap);

// --- Command Center: live presence snapshot ---
router.get('/presence', getPresence);

// --- AI Analytics ---
router.get('/analytics', getAnalytics);

// --- Audit Logs ---
router.get(
  '/audit-logs',
  validate([
    ...pageQuery,
    query('action').optional().isIn(AUDIT_ACTIONS),
    query('entityType').optional().isIn(ENTITY_TYPES),
    query('search').optional().isString().trim(),
  ]),
  getAuditLogs
);

// --- System Health ---
router.get('/system-health', getSystemHealth);

// --- Error Logs ---
router.get('/error-logs', validate(pageQuery), getErrorLogs);
router.get('/error-logs/summary', getErrorLogsSummary);

// --- Reports ---
router.get(
  '/reports/export',
  validate([
    query('type').isIn(['donations', 'deliveries', 'ngos', 'volunteers']),
    query('format').isIn(['csv', 'pdf', 'excel', 'xlsx']),
  ]),
  exportReport
);

module.exports = router;
