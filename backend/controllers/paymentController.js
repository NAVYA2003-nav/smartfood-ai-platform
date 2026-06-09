const crypto = require('crypto');
const asyncHandler = require('express-async-handler');
const Payment = require('../models/Payment');

const MEAL_PRICE = 10; // ₹10 = 1 meal

/* Helper — dynamically load Razorpay only if keys are configured */
function getRazorpay() {
  const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) return null;
  const Razorpay = require('razorpay');
  return new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET });
}

// POST /api/payments/create-order
exports.createOrder = asyncHandler(async (req, res) => {
  const { amount, purpose, description } = req.body;
  if (!amount || amount < 1) {
    return res.status(400).json({ success: false, message: 'Amount must be at least ₹1' });
  }

  const razorpay = getRazorpay();
  const receipt = `sfai_${req.user._id}_${Date.now()}`;
  const mealsSponsored = Math.floor(amount / MEAL_PRICE);

  if (!razorpay) {
    // Demo mode — return a mock order so the frontend can render the UI
    const payment = await Payment.create({
      user: req.user._id,
      amount,
      purpose: purpose || 'food_donation',
      status: 'paid',
      receipt,
      mealsSponsored,
      description: description || 'Demo payment (Razorpay keys not configured)',
      razorpayOrderId: `demo_order_${Date.now()}`,
      razorpayPaymentId: `demo_pay_${Date.now()}`,
    });
    return res.json({
      success: true,
      demo: true,
      message: 'Demo mode — Razorpay keys not configured. Payment recorded without gateway.',
      data: { payment, mealsSponsored },
    });
  }

  const order = await razorpay.orders.create({
    amount: amount * 100,
    currency: 'INR',
    receipt,
    notes: { purpose, userId: String(req.user._id) },
  });

  const payment = await Payment.create({
    user: req.user._id,
    amount,
    purpose: purpose || 'food_donation',
    status: 'created',
    receipt,
    mealsSponsored,
    description,
    razorpayOrderId: order.id,
  });

  res.json({
    success: true,
    data: {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      paymentId: payment._id,
      mealsSponsored,
    },
  });
});

// POST /api/payments/verify
exports.verifyPayment = asyncHandler(async (req, res) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, paymentId } = req.body;

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (secret) {
    const generated = crypto
      .createHmac('sha256', secret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (generated !== razorpaySignature) {
      return res.status(400).json({ success: false, message: 'Payment verification failed' });
    }
  }

  const payment = await Payment.findOneAndUpdate(
    { _id: paymentId, user: req.user._id },
    { status: 'paid', razorpayPaymentId, razorpaySignature },
    { new: true }
  );

  if (!payment) return res.status(404).json({ success: false, message: 'Payment record not found' });

  res.json({ success: true, message: 'Payment verified successfully', data: { payment } });
});

// GET /api/payments/history
exports.getHistory = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, parseInt(req.query.limit) || 10);
  const skip = (page - 1) * limit;

  const [payments, total] = await Promise.all([
    Payment.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Payment.countDocuments({ user: req.user._id }),
  ]);

  res.json({ success: true, data: { payments, total, page, pages: Math.ceil(total / limit) } });
});

// POST /api/payments/webhook — called by Razorpay's servers (NOT the frontend)
// Razorpay signs the raw request body with RAZORPAY_WEBHOOK_SECRET.
// Must be registered BEFORE express.json() middleware (raw body needed).
exports.razorpayWebhook = async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (webhookSecret) {
      const sig = req.headers['x-razorpay-signature'];
      const generated = crypto
        .createHmac('sha256', webhookSecret)
        .update(req.body) // raw Buffer from express.raw()
        .digest('hex');
      if (!sig || generated !== sig) {
        return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
      }
    }

    let event;
    try {
      event = JSON.parse(req.body.toString());
    } catch {
      return res.status(400).json({ success: false, message: 'Invalid JSON payload' });
    }

    const entity = event.payload?.payment?.entity;
    switch (event.event) {
      case 'payment.captured':
        if (entity?.order_id) {
          await Payment.findOneAndUpdate(
            { razorpayOrderId: entity.order_id },
            { status: 'paid', razorpayPaymentId: entity.id }
          );
        }
        break;
      case 'payment.failed':
        if (entity?.order_id) {
          await Payment.findOneAndUpdate(
            { razorpayOrderId: entity.order_id },
            { status: 'failed' }
          );
        }
        break;
      case 'refund.processed':
        if (entity?.payment_id) {
          await Payment.findOneAndUpdate(
            { razorpayPaymentId: entity.payment_id },
            { status: 'refunded' }
          );
        }
        break;
      default:
        break;
    }

    res.json({ success: true, received: true });
  } catch (err) {
    console.error('Razorpay webhook error:', err.message);
    res.status(500).json({ success: false, message: 'Webhook processing failed' });
  }
};

// GET /api/payments/admin-stats  (admin only)
exports.getAdminStats = asyncHandler(async (req, res) => {
  const [totalRevenue, byPurpose, recent] = await Promise.all([
    Payment.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 }, meals: { $sum: '$mealsSponsored' } } },
    ]),
    Payment.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: '$purpose', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Payment.find({ status: 'paid' })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('user', 'name email role')
      .lean(),
  ]);

  res.json({
    success: true,
    data: {
      summary: totalRevenue[0] || { total: 0, count: 0, meals: 0 },
      byPurpose,
      recent,
    },
  });
});
