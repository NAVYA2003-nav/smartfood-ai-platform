const express = require('express');
const { getPlatformStats, getRecentActivity, getActivityTimeline } = require('../controllers/statsController');

const router = express.Router();
router.get('/', getPlatformStats);
router.get('/activity', getRecentActivity);
router.get('/timeline', getActivityTimeline);

module.exports = router;
