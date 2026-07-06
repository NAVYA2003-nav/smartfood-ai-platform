// Mount in app.js: app.use('/api/donor/favorites', favoriteRoutes)
const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const User = require('../models/User');
const { ApiError } = require('../middleware/errorHandler');

const NGO_SUMMARY_FIELDS = 'name email avatar location ngoProfile approvalStatus';

// @desc   List the donor's favorite NGOs
// @route  GET /api/donor/favorites
const listFavorites = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .select('favoriteNgos')
    .populate('favoriteNgos', NGO_SUMMARY_FIELDS);

  res.json({ success: true, message: 'Favorite NGOs fetched successfully', data: { ngos: user.favoriteNgos || [] } });
});

// @desc   Add an NGO to favorites
// @route  POST /api/donor/favorites/:ngoId
const addFavorite = asyncHandler(async (req, res) => {
  const { ngoId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(ngoId)) throw new ApiError(400, 'Invalid NGO id');

  const ngo = await User.findOne({ _id: ngoId, role: 'ngo' }).select('_id');
  if (!ngo) throw new ApiError(404, 'NGO not found');

  await User.updateOne({ _id: req.user._id }, { $addToSet: { favoriteNgos: ngoId } });

  res.json({ success: true, message: 'NGO added to favorites' });
});

// @desc   Remove an NGO from favorites
// @route  DELETE /api/donor/favorites/:ngoId
const removeFavorite = asyncHandler(async (req, res) => {
  const { ngoId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(ngoId)) throw new ApiError(400, 'Invalid NGO id');

  await User.updateOne({ _id: req.user._id }, { $pull: { favoriteNgos: ngoId } });

  res.json({ success: true, message: 'NGO removed from favorites' });
});

module.exports = { listFavorites, addFavorite, removeFavorite };
