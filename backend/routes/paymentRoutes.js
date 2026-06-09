const express = require('express');
const { body } = require('express-validator');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createOrder, verifyPayment, getHistory, getAdminStats, downloadReceipt } = require('../controllers/paymentController');

const router = express.Router();

// Note: POST /api/payments/webhook is registered in app.js before express.json()
// (raw body needed for Razorpay HMAC verification — cannot go through this router).

router.use(protect);

router.post(
  '/create-order',
  validate([
    body('amount').isFloat({ min: 1 }).withMessage('Amount must be at least ₹1'),
    body('purpose').isIn(['food_donation', 'ngo_fundraise', 'sponsor_meals', 'monthly_subscription']),
  ]),
  createOrder
);

router.post(
  '/verify',
  validate([
    body('razorpayOrderId').notEmpty(),
    body('razorpayPaymentId').notEmpty(),
    body('paymentId').notEmpty(),
  ]),
  verifyPayment
);

router.get('/history', getHistory);
router.get('/receipt/:paymentId', downloadReceipt);
router.get('/admin-stats', authorize('admin'), getAdminStats);

module.exports = router;
