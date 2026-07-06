const express = require('express');
const rateLimit = require('express-rate-limit');
const { body, param } = require('express-validator');

const {
  register,
  login,
  refresh,
  logout,
  getMe,
  updateProfile,
  updateLocation,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  changePassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { ROLES, DONOR_TYPES } = require('../models/User');

const router = express.Router();

// Tighter rate limit on auth endpoints — brute-force / spam protection
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please try again in a few minutes.' },
});

const passwordRule = body('password')
  .isLength({ min: 8 })
  .withMessage('Password must be at least 8 characters')
  .matches(/[A-Z]/)
  .withMessage('Password must contain at least one uppercase letter')
  .matches(/[a-z]/)
  .withMessage('Password must contain at least one lowercase letter')
  .matches(/[0-9]/)
  .withMessage('Password must contain at least one number');

router.post(
  '/register',
  authLimiter,
  validate([
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2, max: 100 }),
    body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
    passwordRule,
    body('role').isIn(ROLES.filter((r) => r !== 'admin')).withMessage('Invalid role selected'),
    body('phone').optional({ checkFalsy: true }).matches(/^\+?[0-9]{7,15}$/).withMessage('Invalid phone number'),
    body('organizationName')
      .if(body('role').isIn(['donor', 'ngo']))
      .trim()
      .notEmpty()
      .withMessage('Organization name is required'),
    body('donorType')
      .if(body('role').equals('donor'))
      .isIn(DONOR_TYPES)
      .withMessage('Invalid donor type'),
    body('registrationNumber')
      .if(body('role').equals('ngo'))
      .trim()
      .notEmpty()
      .withMessage('NGO registration number is required'),
  ]),
  register
);

router.get(
  '/verify-email/:token',
  validate([param('token').isHexadecimal().isLength({ min: 64, max: 64 })]),
  verifyEmail
);

router.post(
  '/resend-verification',
  authLimiter,
  validate([body('email').isEmail().normalizeEmail()]),
  resendVerification
);

router.post(
  '/login',
  authLimiter,
  validate([
    body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
    body('rememberMe').optional().isBoolean(),
  ]),
  login
);

router.post('/refresh', refresh);

router.post('/logout', protect, logout);

router.get('/me', protect, getMe);

// Lightweight GPS position update — called silently from LocationTracker every 30 s
router.patch(
  '/location',
  protect,
  validate([
    body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Invalid latitude'),
    body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Invalid longitude'),
    body('address').optional({ checkFalsy: true }).isString().trim().isLength({ max: 500 }),
    body('city').optional({ checkFalsy: true }).isString().trim().isLength({ max: 100 }),
    body('state').optional({ checkFalsy: true }).isString().trim().isLength({ max: 100 }),
    body('country').optional({ checkFalsy: true }).isString().trim().isLength({ max: 100 }),
  ]),
  updateLocation
);

router.patch(
  '/me',
  protect,
  validate([
    body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
    body('phone').optional({ checkFalsy: true }).matches(/^\+?[0-9]{7,15}$/).withMessage('Invalid phone number'),
    body('organizationName').optional({ checkFalsy: true }).trim().isLength({ max: 150 }),
    body('donorType').optional({ checkFalsy: true }).isIn(DONOR_TYPES).withMessage('Invalid donor type'),
    body('registrationNumber').optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
    body('capacity').optional({ checkFalsy: true }).isInt({ min: 0 }).withMessage('Capacity must be a positive number (meals/day)'),
    body('locationLat').optional().isFloat({ min: -90, max: 90 }),
    body('locationLng').optional().isFloat({ min: -180, max: 180 }),
    body('locationAddress').optional({ checkFalsy: true }).trim().isLength({ max: 300 }),
  ]),
  updateProfile
);

router.post(
  '/forgot-password',
  authLimiter,
  validate([body('email').isEmail().normalizeEmail()]),
  forgotPassword
);

router.post(
  '/reset-password/:token',
  authLimiter,
  validate([param('token').isHexadecimal().isLength({ min: 64, max: 64 }), passwordRule]),
  resetPassword
);

router.put(
  '/change-password',
  protect,
  validate([
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').custom((value, { req }) => value !== req.body.currentPassword).withMessage('New password must differ from current password'),
    body('newPassword')
      .isLength({ min: 8 })
      .matches(/[A-Z]/)
      .matches(/[a-z]/)
      .matches(/[0-9]/)
      .withMessage('New password must be at least 8 characters and include upper, lower case letters and a number'),
  ]),
  changePassword
);

module.exports = router;
