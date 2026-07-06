const crypto = require('crypto');
const asyncHandler = require('express-async-handler');
const PDFDocument = require('pdfkit');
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
  // Razorpay caps `receipt` at 40 chars — keep it unique with a trimmed user id + timestamp.
  const receipt = `sfai_${Date.now()}_${req.user._id.toString().slice(-6)}`;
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

// GET /api/payments/receipt/:paymentId  — PDF receipt
exports.downloadReceipt = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({ _id: req.params.paymentId, user: req.user._id })
    .populate('user', 'name email')
    .lean();

  if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });

  const doc = new PDFDocument({ size: 'A4', margin: 0 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="receipt-${payment._id}.pdf"`);
  doc.pipe(res);

  const BRAND = '#E23744';
  const DARK = '#0F172A';
  const SLATE = '#64748B';
  const LIGHT = '#F8FAFC';
  const BORDER = '#E2E8F0';
  const pw = doc.page.width;

  // Background
  doc.rect(0, 0, pw, doc.page.height).fill(LIGHT);
  doc.rect(0, 0, pw, 140).fill(BRAND);
  doc.rect(0, 0, 8, doc.page.height).fill('#B91C1C');

  // Header
  doc.fillColor('white').fontSize(22).font('Helvetica-Bold').text('SmartFood AI', 52, 36);
  doc.fontSize(10).font('Helvetica').fillColor('rgba(255,255,255,0.8)').text('Donation Receipt', 52, 64);

  const receiptNo = `SFAI-RCP-${payment._id.toString().slice(-8).toUpperCase()}`;
  doc.fontSize(10).text(receiptNo, pw - 200, 50, { align: 'right', width: 148 });
  doc.fontSize(9).text(new Date(payment.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }), pw - 200, 70, { align: 'right', width: 148 });

  const badge = payment.status === 'paid' ? '✓ PAID' : payment.status.toUpperCase();
  const badgeColor = payment.status === 'paid' ? '#06D6A0' : '#F59E0B';
  doc.rect(pw - 100, 96, 60, 22).fill(badgeColor);
  doc.fontSize(9).font('Helvetica-Bold').fillColor('white').text(badge, pw - 96, 102, { width: 52, align: 'center' });

  // Donor info
  let y = 176;
  doc.fontSize(10).font('Helvetica-Bold').fillColor(BRAND).text('DONOR INFORMATION', 52, y, { characterSpacing: 1 });
  y += 18;

  const infoLeft = [['Name', payment.user?.name || 'N/A'], ['Email', payment.user?.email || 'N/A']];
  infoLeft.forEach(([label, value]) => {
    doc.rect(52, y, pw - 104, 44).fill('white').stroke(BORDER).lineWidth(0.5);
    doc.fillColor(SLATE).fontSize(9).font('Helvetica').text(label, 66, y + 8);
    doc.fillColor(DARK).fontSize(12).font('Helvetica-Bold').text(value, 66, y + 22);
    y += 54;
  });

  // Payment details
  y += 8;
  doc.fontSize(10).font('Helvetica-Bold').fillColor(BRAND).text('PAYMENT DETAILS', 52, y, { characterSpacing: 1 });
  y += 18;

  const detailCols = [
    ['Amount Donated', `₹${payment.amount.toLocaleString('en-IN')}`],
    ['Meals Sponsored', `${payment.mealsSponsored || 0}`],
    ['Purpose', (payment.purpose || 'food_donation').replace(/_/g, ' ')],
    ['Payment ID', payment.razorpayPaymentId || payment._id.toString().slice(-8)],
  ];

  const colW = (pw - 120) / 2;
  for (let i = 0; i < detailCols.length; i++) {
    const [label, value] = detailCols[i];
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = 52 + col * (colW + 16);
    const cy = y + row * 60;
    doc.rect(cx, cy, colW, 50).fill('white').stroke(BORDER).lineWidth(0.5);
    doc.fillColor(SLATE).fontSize(9).font('Helvetica').text(label, cx + 14, cy + 8);
    doc.fillColor(DARK).fontSize(12).font('Helvetica-Bold').text(String(value), cx + 14, cy + 24, { width: colW - 28, ellipsis: true });
  }
  y += Math.ceil(detailCols.length / 2) * 60 + 12;

  // Thank you box
  y += 8;
  doc.roundedRect(52, y, pw - 104, 60, 8).fill(`${BRAND}10`);
  doc.fillColor(BRAND).fontSize(12).font('Helvetica-Bold').text('Thank you for your generous donation! 🍱', 66, y + 12);
  doc.fillColor(SLATE).fontSize(10).font('Helvetica')
    .text(`Your contribution of ₹${payment.amount.toLocaleString('en-IN')} helps sponsor ${payment.mealsSponsored || 0} meals.`, 66, y + 32, { width: pw - 132 });

  // Footer
  const ph = doc.page.height;
  doc.moveTo(52, ph - 64).lineTo(pw - 52, ph - 64).lineWidth(1).stroke(BORDER);
  doc.fontSize(8).fillColor(SLATE).font('Helvetica')
    .text('This is a computer-generated receipt. Verify at smartfoodai.com/verify', 52, ph - 50, { align: 'center', width: pw - 104 });

  doc.end();
});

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
