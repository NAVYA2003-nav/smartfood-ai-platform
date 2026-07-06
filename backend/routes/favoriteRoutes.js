// Mount in app.js: app.use('/api/donor/favorites', favoriteRoutes)
const express = require('express');
const { param } = require('express-validator');
const { listFavorites, addFavorite, removeFavorite } = require('../controllers/favoriteController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect, authorize('donor'));

router.get('/', listFavorites);
router.post('/:ngoId', validate([param('ngoId').isMongoId().withMessage('Invalid NGO id')]), addFavorite);
router.delete('/:ngoId', validate([param('ngoId').isMongoId().withMessage('Invalid NGO id')]), removeFavorite);

module.exports = router;
