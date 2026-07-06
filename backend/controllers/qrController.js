// Mount in app.js: app.use('/api/qr', require('./routes/qrRoutes'));
// Requires: npm install qrcode (already added to package.json)

const asyncHandler = require('express-async-handler');
const Donation = require('../models/Donation');
const Delivery = require('../models/Delivery');
const { ApiError } = require('../middleware/errorHandler');

// Helper: check whether the requesting user is involved with a donation
function isInvolved(donation, userId, role) {
  if (role === 'admin') return true;
  const id = userId.toString();
  if (donation.donor?.toString() === id) return true;
  if (donation.assignedNgo?.toString() === id) return true;
  if (donation.assignedVolunteer?.toString() === id) return true;
  return false;
}

// ─── Allowed donation statuses per scan type ───────────────────────────────
const PICKUP_STATUSES = ['volunteer_assigned', 'ngo_assigned'];
const DELIVERY_STATUSES = ['picked_up', 'in_transit'];

// @desc   Get QR code + scan history for a donation
// @route  GET /api/qr/donation/:donationId
// @access Protected (donor | assigned vol/NGO | admin)
const getDonationQr = asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.donationId)
    .select('donor assignedNgo assignedVolunteer foodName status qrCode qrScanHistory')
    .populate('qrScanHistory.scannedBy', 'name role avatar');

  if (!donation) throw new ApiError(404, 'Donation not found');
  if (!isInvolved(donation, req.user._id, req.user.role)) {
    throw new ApiError(403, 'You are not authorised to view this QR code');
  }
  if (!donation.qrCode?.token) {
    throw new ApiError(404, 'QR code has not been generated for this donation yet');
  }

  res.json({
    success: true,
    data: {
      donationId: donation._id,
      foodName: donation.foodName,
      status: donation.status,
      qrDataUrl: donation.qrCode.dataUrl,
      qrToken: donation.qrCode.token,
      generatedAt: donation.qrCode.generatedAt,
      scanHistory: donation.qrScanHistory,
    },
  });
});

// @desc   Scan a QR code (pickup or delivery confirmation)
// @route  POST /api/qr/scan
// @access Protected
const scanQr = asyncHandler(async (req, res) => {
  const { token, scanType, latitude, longitude, note } = req.body;

  if (!token || !scanType) {
    throw new ApiError(400, 'token and scanType are required');
  }
  if (!['pickup', 'delivery', 'verify'].includes(scanType)) {
    throw new ApiError(400, 'scanType must be pickup, delivery, or verify');
  }

  const donation = await Donation.findOne({ 'qrCode.token': token });
  if (!donation) throw new ApiError(404, 'Invalid or unrecognised QR code');

  const userId = req.user._id;
  const userRole = req.user.role;

  // ── Role + status validation ──────────────────────────────────────────────
  if (scanType === 'pickup') {
    if (userRole !== 'volunteer') {
      throw new ApiError(403, 'Only volunteers can scan for pickup');
    }
    if (donation.assignedVolunteer?.toString() !== userId.toString()) {
      throw new ApiError(403, 'You are not the assigned volunteer for this donation');
    }
    if (!PICKUP_STATUSES.includes(donation.status)) {
      throw new ApiError(400, `Cannot scan for pickup when status is '${donation.status}'`);
    }
  } else if (scanType === 'delivery') {
    if (userRole !== 'ngo') {
      throw new ApiError(403, 'Only NGOs can scan for delivery confirmation');
    }
    if (donation.assignedNgo?.toString() !== userId.toString()) {
      throw new ApiError(403, 'You are not the assigned NGO for this donation');
    }
    if (!DELIVERY_STATUSES.includes(donation.status)) {
      throw new ApiError(400, `Cannot scan for delivery when status is '${donation.status}'`);
    }
  } else {
    // 'verify' — any involved party
    if (!isInvolved(donation, userId, userRole)) {
      throw new ApiError(403, 'You are not authorised to scan this QR code');
    }
  }

  // ── Duplicate scan prevention ─────────────────────────────────────────────
  const alreadyScanned = donation.qrScanHistory.some(
    (s) =>
      s.scannedBy?.toString() === userId.toString() &&
      s.scanType === scanType &&
      scanType !== 'verify' // allow multiple verify scans
  );
  if (alreadyScanned) {
    throw new ApiError(409, `You have already performed a '${scanType}' scan for this donation`);
  }

  // ── Build scan record ─────────────────────────────────────────────────────
  const scanRecord = {
    scannedBy: userId,
    role: userRole,
    scanType,
    timestamp: new Date(),
    note: note || undefined,
  };
  if (latitude != null && longitude != null) {
    scanRecord.location = { type: 'Point', coordinates: [Number(longitude), Number(latitude)] };
  }
  donation.qrScanHistory.push(scanRecord);

  // ── Status transitions ────────────────────────────────────────────────────
  if (scanType === 'pickup') {
    donation.status = 'picked_up';

    // Update the associated delivery doc
    const delivery = await Delivery.findOne({ donation: donation._id });
    if (delivery) {
      delivery.status = 'picked_up';
      await delivery.save();
    }
  } else if (scanType === 'delivery') {
    donation.status = 'delivered';

    const delivery = await Delivery.findOne({ donation: donation._id });
    if (delivery) {
      delivery.status = 'delivered';
      await delivery.save();
    }
  }

  await donation.save();

  // ── Socket events ─────────────────────────────────────────────────────────
  const io = req.app.get('io');
  if (io) {
    const payload = {
      donationId: donation._id,
      scanType,
      scannedBy: userId,
      role: userRole,
      timestamp: scanRecord.timestamp,
      newStatus: donation.status,
    };
    // Notify donor, assigned NGO, assigned volunteer
    [
      donation.donor?.toString(),
      donation.assignedNgo?.toString(),
      donation.assignedVolunteer?.toString(),
    ]
      .filter(Boolean)
      .forEach((roomId) => io.to(roomId).emit('qr:scanned', payload));

    // Delivery confirmed via QR (the alternate path to the manual "Complete
    // Delivery" button) also moves meals-saved/impact counters and rankings.
    if (scanType === 'delivery') {
      io.emit('stats:update', { reason: 'qr:delivery' });
      io.emit('leaderboard:update', { reason: 'qr:delivery' });
    }
  }

  const messages = {
    pickup: 'Pickup confirmed via QR scan. Donation status updated to picked_up.',
    delivery: 'Delivery confirmed via QR scan. Donation marked as delivered.',
    verify: 'QR code verified successfully.',
  };

  res.json({
    success: true,
    message: messages[scanType],
    data: {
      donationId: donation._id,
      foodName: donation.foodName,
      newStatus: donation.status,
      scanRecord,
      totalScans: donation.qrScanHistory.length,
    },
  });
});

// @desc   Public QR token verification (e.g., printed QR for physical checks)
// @route  GET /api/qr/verify/:token
// @access Public
const verifyQrToken = asyncHandler(async (req, res) => {
  const donation = await Donation.findOne({ 'qrCode.token': req.params.token })
    .select('foodName status estimatedMeals qrCode.generatedAt qrScanHistory donor assignedNgo assignedVolunteer')
    .populate('donor', 'name')
    .populate('assignedNgo', 'name')
    .populate('assignedVolunteer', 'name');

  if (!donation) {
    return res.json({ success: true, data: { valid: false, message: 'QR token not recognised' } });
  }

  res.json({
    success: true,
    data: {
      valid: true,
      donationId: donation._id,
      foodName: donation.foodName,
      estimatedMeals: donation.estimatedMeals,
      status: donation.status,
      generatedAt: donation.qrCode?.generatedAt,
      donor: donation.donor?.name,
      assignedNgo: donation.assignedNgo?.name,
      assignedVolunteer: donation.assignedVolunteer?.name,
      scans: donation.qrScanHistory.length,
      scanSummary: donation.qrScanHistory.map((s) => ({
        scanType: s.scanType,
        role: s.role,
        timestamp: s.timestamp,
      })),
    },
  });
});

module.exports = { getDonationQr, scanQr, verifyQrToken };
