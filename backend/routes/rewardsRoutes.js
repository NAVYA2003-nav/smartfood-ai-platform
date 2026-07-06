const express = require('express');
const { getMyRewards, getBadges } = require('../controllers/rewardsController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/badges', getBadges);
router.get('/me', protect, getMyRewards);

module.exports = router;
