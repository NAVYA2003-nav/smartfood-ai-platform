// Mount in app.js: app.use('/api/qr', require('./routes/qrRoutes'));

const express = require('express');
const { protect } = require('../middleware/auth');
const { getDonationQr, scanQr, verifyQrToken } = require('../controllers/qrController');

const router = express.Router();

// Public — verify a token without auth (for printed QR labels)
router.get('/verify/:token', verifyQrToken);

// Protected
router.get('/donation/:donationId', protect, getDonationQr);
router.post('/scan', protect, scanQr);

module.exports = router;
