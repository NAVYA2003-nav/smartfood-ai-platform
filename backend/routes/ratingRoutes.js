// Mount in app.js: app.use('/api/ratings', ratingRoutes)
const express = require('express');
const { protect } = require('../middleware/auth');
const { submitRating, getMyRatings, getMyGivenRatings, getRatingsForUser } = require('../controllers/ratingController');

const router = express.Router();

router.post('/', protect, submitRating);
router.get('/me', protect, getMyRatings);
router.get('/given', protect, getMyGivenRatings);
router.get('/user/:userId', protect, getRatingsForUser);

module.exports = router;
