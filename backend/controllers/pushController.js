const asyncHandler = require('express-async-handler');
const User = require('../models/User');

const MAX_TOKENS_PER_USER = 10;

// POST /api/push/register  — store a push token for the authenticated user
exports.registerToken = asyncHandler(async (req, res) => {
  const { token, platform = 'expo' } = req.body;
  if (!token) return res.status(400).json({ success: false, message: 'token is required' });

  const user = await User.findById(req.user._id);

  // Deduplicate: remove existing entry with same token (prevents stale duplicates)
  user.pushTokens = user.pushTokens.filter((t) => t.token !== token);

  // Enforce max tokens per user (drop oldest)
  if (user.pushTokens.length >= MAX_TOKENS_PER_USER) {
    user.pushTokens = user.pushTokens.slice(-(MAX_TOKENS_PER_USER - 1));
  }

  user.pushTokens.push({ token, platform, addedAt: new Date() });
  await user.save({ validateBeforeSave: false });

  res.json({ success: true, message: 'Push token registered' });
});

// DELETE /api/push/unregister  — remove a specific push token
exports.unregisterToken = asyncHandler(async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ success: false, message: 'token is required' });

  await User.findByIdAndUpdate(req.user._id, {
    $pull: { pushTokens: { token } },
  });

  res.json({ success: true, message: 'Push token removed' });
});
