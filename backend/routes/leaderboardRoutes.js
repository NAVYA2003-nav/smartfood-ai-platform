const express = require('express');
const { getLeaderboard } = require('../controllers/rewardsController');

const router = express.Router();

// Public — no auth required for viewing the leaderboard
router.get('/', getLeaderboard);

module.exports = router;
