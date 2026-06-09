const asyncHandler = require('express-async-handler');
const { ApiError } = require('./errorHandler');
const { verifyAccessToken, ACCESS_COOKIE } = require('../utils/tokenUtils');
const User = require('../models/User');

const extractToken = (req) => {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.split(' ')[1];
  }
  if (req.cookies && req.cookies[ACCESS_COOKIE]) {
    return req.cookies[ACCESS_COOKIE];
  }
  return null;
};

/**
 * Verifies the access token and attaches the authenticated user to req.user.
 * Rejects suspended/inactive accounts.
 */
const protect = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    throw new ApiError(401, 'Not authorized — no access token provided');
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    throw new ApiError(401, 'Not authorized — invalid or expired token');
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new ApiError(401, 'Not authorized — user no longer exists');
  }
  if (user.isSuspended || !user.isActive) {
    throw new ApiError(403, 'Your account has been suspended. Contact support for assistance.');
  }

  req.user = user;
  next();
});

/**
 * Restricts access to the given roles. Use after `protect`.
 *   router.get('/admin-only', protect, authorize('admin'), handler)
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    throw new ApiError(401, 'Not authorized');
  }
  if (!roles.includes(req.user.role)) {
    throw new ApiError(403, `Role '${req.user.role}' is not permitted to access this resource`);
  }
  next();
};

/**
 * For ngo/volunteer roles that require admin approval before they can use the platform.
 */
const requireApproved = (req, res, next) => {
  if (!req.user) {
    throw new ApiError(401, 'Not authorized');
  }
  if (['ngo', 'volunteer'].includes(req.user.role) && req.user.approvalStatus !== 'approved') {
    throw new ApiError(
      403,
      req.user.approvalStatus === 'rejected'
        ? 'Your account application was rejected. Contact support for details.'
        : 'Your account is pending admin approval.'
    );
  }
  next();
};

module.exports = { protect, authorize, requireApproved };
