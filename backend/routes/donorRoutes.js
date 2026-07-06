// Mount in app.js: app.use('/api/donor', donorRoutes)
const express = require('express');
const { query } = require('express-validator');
const { getNearbyNgos } = require('../controllers/donorController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect, authorize('donor'));

router.get(
  '/nearby-ngos',
  validate([
    query('lat').optional().isFloat({ min: -90, max: 90 }),
    query('lng').optional().isFloat({ min: -180, max: 180 }),
    query('radiusKm').optional().isFloat({ min: 1, max: 200 }),
  ]),
  getNearbyNgos
);

module.exports = router;
