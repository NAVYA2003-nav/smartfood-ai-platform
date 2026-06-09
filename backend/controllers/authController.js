const asyncHandler = require('express-async-handler');

const User = require('../models/User');
const Notification = require('../models/Notification');
const { ApiError } = require('../middleware/errorHandler');
const sendEmail = require('../utils/sendEmail');
const emailTemplates = require('../utils/emailTemplates');
const {
  signAccessToken,
  signRefreshToken,
  hashToken,
  verifyRefreshToken,
  setAuthCookies,
  clearAuthCookies,
  REFRESH_COOKIE,
} = require('../utils/tokenUtils');

const sanitizeUser = (user) => user.toJSON();

const issueSession = async (res, user) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  user.refreshTokenHash = hashToken(refreshToken);
  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  setAuthCookies(res, { accessToken, refreshToken });

  return { accessToken, refreshToken };
};

// @desc    Register a new user (donor / ngo / volunteer). Admin accounts are not self-registrable.
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, organizationName, donorType, registrationNumber, location } = req.body;

  if (role === 'admin') {
    throw new ApiError(403, 'Admin accounts cannot be self-registered');
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const userData = {
    name,
    email,
    password,
    role,
    phone,
    location: location || undefined,
  };

  if (role === 'donor') {
    userData.donorProfile = { organizationName, donorType };
  } else if (role === 'ngo') {
    userData.ngoProfile = { organizationName, registrationNumber };
  }

  const user = new User(userData);
  const verificationToken = user.generateEmailVerificationToken();
  await user.save();

  const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${verificationToken}`;
  const verifyTpl = emailTemplates.emailVerification({ name: user.name, verifyUrl });
  await sendEmail({ to: user.email, ...verifyTpl, type: 'emailVerification' });

  if (user.role === 'ngo') {
    const admins = await User.find({ role: 'admin' }).select('_id');
    await Notification.insertMany(
      admins.map((admin) => ({
        recipient: admin._id,
        type: 'account_approval',
        title: 'New NGO awaiting approval',
        message: `${user.name} (${organizationName || 'NGO'}) registered and is awaiting approval.`,
        priority: 'normal',
      }))
    );
  }

  res.status(201).json({
    success: true,
    message:
      user.role === 'ngo'
        ? 'Registration successful. Please verify your email — your NGO account will also need admin approval before you can log in.'
        : 'Registration successful. Please check your email to verify your account.',
    user: sanitizeUser(user),
  });
});

// @desc    Verify email address using the token emailed to the user
// @route   GET /api/auth/verify-email/:token
// @access  Public
const verifyEmail = asyncHandler(async (req, res) => {
  const hashed = hashToken(req.params.token);

  const user = await User.findOne({
    emailVerificationToken: hashed,
    emailVerificationExpire: { $gt: Date.now() },
  }).select('+emailVerificationToken +emailVerificationExpire');

  if (!user) {
    throw new ApiError(400, 'Verification link is invalid or has expired');
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpire = undefined;
  await user.save({ validateBeforeSave: false });

  // Send welcome email after verification (non-blocking)
  const welcomeTpl = emailTemplates.welcome({ name: user.name, role: user.role });
  sendEmail({ to: user.email, ...welcomeTpl, type: 'welcome' }).catch(() => {});

  res.json({ success: true, message: 'Email verified successfully. You can now log in.' });
});

// @desc    Resend the email verification link
// @route   POST /api/auth/resend-verification
// @access  Public
const resendVerification = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email?.toLowerCase() });

  // Always respond the same way to avoid leaking which emails are registered
  if (user && !user.isEmailVerified) {
    const verificationToken = user.generateEmailVerificationToken();
    await user.save({ validateBeforeSave: false });

    const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${verificationToken}`;
    const resendTpl = emailTemplates.resendVerification({ name: user.name, verifyUrl });
    await sendEmail({ to: user.email, ...resendTpl, type: 'resendVerification' });
  }

  res.json({ success: true, message: 'If an account with that email exists and is unverified, a new link has been sent.' });
});

// @desc    Log in with email & password, issue access + refresh tokens
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email?.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (user.isSuspended || !user.isActive) {
    throw new ApiError(403, 'Your account has been suspended. Contact support for assistance.');
  }

  if (!user.isEmailVerified) {
    throw new ApiError(403, 'Please verify your email address before logging in');
  }

  if (['ngo', 'volunteer'].includes(user.role) && user.approvalStatus === 'pending') {
    throw new ApiError(403, 'Your account is awaiting admin approval. You will be notified once approved.');
  }
  if (['ngo', 'volunteer'].includes(user.role) && user.approvalStatus === 'rejected') {
    throw new ApiError(403, 'Your account application was rejected. Contact support for details.');
  }

  const { accessToken, refreshToken } = await issueSession(res, user);

  res.json({
    success: true,
    message: 'Login successful',
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  });
});

// @desc    Exchange a valid refresh token (cookie or body) for a new access/refresh pair
// @route   POST /api/auth/refresh
// @access  Public (requires valid refresh token)
const refresh = asyncHandler(async (req, res) => {
  const incoming = req.cookies?.[REFRESH_COOKIE] || req.body?.refreshToken;
  if (!incoming) {
    throw new ApiError(401, 'Refresh token missing');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(incoming);
  } catch (err) {
    throw new ApiError(401, 'Refresh token is invalid or expired');
  }

  const user = await User.findById(decoded.id).select('+refreshTokenHash');
  if (!user || user.refreshTokenHash !== hashToken(incoming)) {
    // Possible token reuse/theft — invalidate the stored token defensively
    if (user) {
      user.refreshTokenHash = undefined;
      await user.save({ validateBeforeSave: false });
    }
    throw new ApiError(401, 'Refresh token is no longer valid — please log in again');
  }

  if (user.isSuspended || !user.isActive) {
    throw new ApiError(403, 'Your account has been suspended');
  }

  const { accessToken, refreshToken } = await issueSession(res, user);

  res.json({ success: true, accessToken, refreshToken });
});

// @desc    Log out — revoke the refresh token and clear auth cookies
// @route   POST /api/auth/logout
// @access  Private
const logout = asyncHandler(async (req, res) => {
  const incoming = req.cookies?.[REFRESH_COOKIE];

  if (incoming) {
    try {
      const decoded = verifyRefreshToken(incoming);
      await User.findByIdAndUpdate(decoded.id, { $unset: { refreshTokenHash: 1 } });
    } catch (err) {
      // Token already invalid/expired — nothing to revoke
    }
  }

  clearAuthCookies(res);
  res.json({ success: true, message: 'Logged out successfully' });
});

// @desc    Get the currently authenticated user's profile
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: sanitizeUser(req.user) });
});

// @desc    Request a password reset email
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email?.toLowerCase() });

  if (user) {
    const rawToken = user.generatePasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${rawToken}`;
    const resetTpl = emailTemplates.forgotPassword({ name: user.name, resetUrl });
    await sendEmail({ to: user.email, ...resetTpl, type: 'forgotPassword' });
  }

  // Always return success to avoid revealing whether an email is registered
  res.json({ success: true, message: 'If an account with that email exists, a password reset link has been sent.' });
});

// @desc    Reset password using the token emailed to the user
// @route   POST /api/auth/reset-password/:token
// @access  Public
const resetPassword = asyncHandler(async (req, res) => {
  const { password } = req.body;
  const hashed = hashToken(req.params.token);

  const user = await User.findOne({
    passwordResetToken: hashed,
    passwordResetExpire: { $gt: Date.now() },
  }).select('+passwordResetToken +passwordResetExpire');

  if (!user) {
    throw new ApiError(400, 'Password reset link is invalid or has expired');
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpire = undefined;
  user.refreshTokenHash = undefined; // force re-login on all devices
  await user.save();

  // Send confirmation email (non-blocking)
  const confirmTpl = emailTemplates.passwordResetConfirm({ name: user.name });
  sendEmail({ to: user.email, ...confirmTpl, type: 'passwordResetConfirm' }).catch(() => {});

  res.json({ success: true, message: 'Password reset successful. Please log in with your new password.' });
});

// @desc    Change password while authenticated
// @route   PUT /api/auth/change-password
// @access  Private
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword))) {
    throw new ApiError(401, 'Current password is incorrect');
  }

  user.password = newPassword;
  user.refreshTokenHash = undefined;
  await user.save();

  clearAuthCookies(res);
  res.json({ success: true, message: 'Password changed successfully. Please log in again.' });
});

// @desc    Update the authenticated user's profile (name, phone, location, role-specific profile)
// @route   PATCH /api/auth/me
// @access  Private
const updateProfile = asyncHandler(async (req, res) => {
  const {
    name,
    phone,
    organizationName,
    donorType,
    registrationNumber,
    capacity,
    vehicleType,
    isAvailable,
    locationLat,
    locationLng,
    locationAddress,
  } = req.body;

  const user = await User.findById(req.user._id);

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;

  if (locationLat !== undefined && locationLng !== undefined) {
    user.location = {
      type: 'Point',
      coordinates: [Number(locationLng), Number(locationLat)],
      address: locationAddress ?? user.location?.address ?? '',
    };
  } else if (locationAddress !== undefined) {
    user.location.address = locationAddress;
  }

  if (user.role === 'donor') {
    if (organizationName !== undefined) user.donorProfile.organizationName = organizationName;
    if (donorType !== undefined) user.donorProfile.donorType = donorType;
  } else if (user.role === 'ngo') {
    if (organizationName !== undefined) user.ngoProfile.organizationName = organizationName;
    if (registrationNumber !== undefined) user.ngoProfile.registrationNumber = registrationNumber;
    if (capacity !== undefined) user.ngoProfile.capacity = Number(capacity);
  } else if (user.role === 'volunteer') {
    if (vehicleType !== undefined) user.volunteerProfile.vehicleType = vehicleType;
    if (isAvailable !== undefined) user.volunteerProfile.isAvailable = Boolean(isAvailable);
  }

  await user.save({ validateBeforeSave: false });

  res.json({ success: true, message: 'Profile updated successfully', user: sanitizeUser(user) });
});

// @desc    Lightweight GPS location update — called every 30 s from LocationTracker
// @route   PATCH /api/auth/location
// @access  Private
const updateLocation = asyncHandler(async (req, res) => {
  const { latitude, longitude, address, city, state, country } = req.body;

  if (typeof latitude !== 'number' || typeof longitude !== 'number') {
    return res.status(400).json({ success: false, message: 'latitude and longitude must be numbers' });
  }
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return res.status(400).json({ success: false, message: 'Coordinates out of valid range' });
  }

  const fullAddress = [address, city, state, country].filter(Boolean).join(', ');

  await User.findByIdAndUpdate(req.user._id, {
    $set: {
      'location.type': 'Point',
      'location.coordinates': [longitude, latitude],
      'location.address': fullAddress || '',
      lastSeen: new Date(),
    },
  });

  res.json({ success: true, message: 'Location updated' });
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  getMe,
  updateProfile,
  updateLocation,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  changePassword,
};
