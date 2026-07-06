const os = require('os');
const mongoose = require('mongoose');
const asyncHandler = require('express-async-handler');

const User = require('../models/User');
const Donation = require('../models/Donation');
const Delivery = require('../models/Delivery');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const ErrorLog = require('../models/ErrorLog');
const Payment = require('../models/Payment');
const { ApiError } = require('../middleware/errorHandler');
const { recordAudit } = require('../utils/auditLog');
const { deriveAccountStatus, ROLE_STATUS_OPTIONS, ALLOWED_TRANSITIONS } = require('../utils/accountStatus');
const sendEmail = require('../utils/sendEmail');
const emailTemplates = require('../utils/emailTemplates');
const { buildCsv, buildPdf, buildExcel } = require('../utils/reportBuilder');
const AIModel = require('../models/AIModel');
const { distanceKmBetween, scoreExpiryUrgency, expiryRiskLabel } = require('../services/recommendationService');
const demandForecastService = require('../services/demandForecastService');
const hungerPredictionService = require('../services/hungerPredictionService');

const { ROLES, APPROVAL_STATUSES } = User;
const { TERMINAL_STATUSES } = Donation;

const PAGE_SIZE = 10;
const ACTIVE_DELIVERY_STATUSES = ['assigned', 'picked_up', 'on_the_way'];
const AVG_SPEED_KMH = { bike: 18, car: 32, van: 28, on_foot: 5, other: 20 };

const round1 = (n) => Math.round((n || 0) * 10) / 10;
const speedFor = (vehicleType) => AVG_SPEED_KMH[vehicleType] || AVG_SPEED_KMH.other;

const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hasRealLocation = (point) =>
  Array.isArray(point?.coordinates) && point.coordinates.length === 2 && point.coordinates.some((c) => c !== 0);

const paginationOf = (req, maxLimit = 50) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(maxLimit, Number(req.query.limit) || PAGE_SIZE);
  return { page, limit, skip: (page - 1) * limit };
};

const buildPagination = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});

const lastNMonths = (n) => {
  const months = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ year: d.getFullYear(), month: d.getMonth() + 1 });
  }
  return months;
};

const daysInMonth = (year, month) => new Date(year, month, 0).getDate();
const monthKey = (year, month) => `${year}-${month}`;

// ---------------------------------------------------------------------------
// Overview Dashboard
// ---------------------------------------------------------------------------

// @desc   Live, aggregated counters for the admin overview cards — every value
//         is computed from MongoDB on each request, nothing is hardcoded.
// @route  GET /api/admin/overview
const getOverview = asyncHandler(async (req, res) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    totalUsers,
    activeNgos,
    activeVolunteers,
    activeDonations,
    deliveriesToday,
    mealsAgg,
    deliveredCount,
    totalDonations,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: 'ngo', approvalStatus: 'approved', isActive: true, isSuspended: false }),
    User.countDocuments({ role: 'volunteer', approvalStatus: 'approved', isActive: true, isSuspended: false }),
    Donation.countDocuments({ status: { $nin: TERMINAL_STATUSES } }),
    Delivery.countDocuments({ 'timestamps_.assignedAt': { $gte: startOfToday } }),
    Donation.aggregate([
      { $match: { status: 'delivered' } },
      { $group: { _id: null, meals: { $sum: '$estimatedMeals' } } },
    ]),
    Donation.countDocuments({ status: 'delivered' }),
    Donation.countDocuments({}),
  ]);

  const mealsSaved = mealsAgg[0]?.meals || 0;
  // Mirrors the donor flow's own kg<->meals assumption (estimateMealsFromQuantity
  // treats 1kg ≈ 2.5 meals) so "waste reduced" stays internally consistent
  // with numbers already shown elsewhere in the app — not a new fabricated ratio.
  const wasteReducedKg = round1(mealsSaved / 2.5);
  const successRate = totalDonations > 0 ? Math.round((deliveredCount / totalDonations) * 100) : 0;

  res.json({
    success: true,
    message: 'Overview fetched successfully',
    data: {
      totalUsers,
      activeNgos,
      activeVolunteers,
      activeDonations,
      deliveriesToday,
      mealsSaved,
      wasteReducedKg,
      successRate,
    },
  });
});

// ---------------------------------------------------------------------------
// User Management (donors / ngos / volunteers — admins excluded from listing)
// ---------------------------------------------------------------------------

// @desc   Search/filter users by role and status
// @route  GET /api/admin/users
const getUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginationOf(req);

  const filter = { role: { $ne: 'admin' } };
  if (req.query.role && ROLES.includes(req.query.role)) filter.role = req.query.role;

  if (req.query.status === 'suspended') filter.isSuspended = true;
  else if (req.query.status === 'inactive') filter.isActive = false;
  else if (req.query.status === 'active') {
    filter.isSuspended = false;
    filter.isActive = true;
  } else if (req.query.status && APPROVAL_STATUSES.includes(req.query.status)) {
    filter.approvalStatus = req.query.status;
  }

  if (req.query.search) {
    const re = new RegExp(escapeRegExp(req.query.search.trim()), 'i');
    filter.$or = [{ name: re }, { email: re }];
  }

  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    message: 'Users fetched successfully',
    data: { items, pagination: buildPagination(page, limit, total) },
  });
});

// @desc   Single user profile
// @route  GET /api/admin/users/:id
const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');

  res.json({ success: true, message: 'User fetched successfully', data: user });
});

// @desc   Edit a user's profile details
// @route  PUT /api/admin/users/:id
const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') throw new ApiError(400, 'Admin accounts cannot be edited here');

  const before = {
    name: user.name,
    phone: user.phone,
    donorProfile: user.donorProfile,
    ngoProfile: user.ngoProfile,
    volunteerProfile: user.volunteerProfile,
  };

  if (req.body.name !== undefined) user.name = req.body.name.trim();
  if (req.body.phone !== undefined) user.phone = req.body.phone.trim() || undefined;

  if (user.role === 'donor' && req.body.donorProfile) {
    Object.assign(user.donorProfile, req.body.donorProfile);
  }
  if (user.role === 'ngo' && req.body.ngoProfile) {
    Object.assign(user.ngoProfile, req.body.ngoProfile);
  }
  if (user.role === 'volunteer' && req.body.volunteerProfile) {
    Object.assign(user.volunteerProfile, req.body.volunteerProfile);
  }

  await user.save();

  await recordAudit({
    actor: req.user,
    action: 'user_updated',
    entityType: user.role === 'donor' ? 'donor' : user.role,
    entityId: user._id,
    entityLabel: user.name,
    before,
    after: {
      name: user.name,
      phone: user.phone,
      donorProfile: user.donorProfile,
      ngoProfile: user.ngoProfile,
      volunteerProfile: user.volunteerProfile,
    },
    message: `Updated profile for "${user.name}" (${user.role})`,
    req,
  });

  res.json({ success: true, message: 'User updated successfully', data: user });
});

// @desc   Suspend a user account (works for donor / ngo / volunteer)
// @route  PATCH /api/admin/users/:id/suspend
const suspendUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') throw new ApiError(400, 'Admin accounts cannot be suspended');
  if (String(user._id) === String(req.user._id)) throw new ApiError(400, 'You cannot suspend your own account');

  user.isSuspended = true;
  user.suspensionReason = req.body.reason?.trim() || 'Suspended by an administrator';
  await user.save();

  await Notification.create({
    recipient: user._id,
    type: 'system',
    title: 'Your account has been suspended',
    message: user.suspensionReason,
    templateKey: 'accountSuspended',
    data: { reason: user.suspensionReason },
    priority: 'urgent',
  });

  await recordAudit({
    actor: req.user,
    action: 'user_suspended',
    entityType: user.role === 'donor' ? 'donor' : user.role,
    entityId: user._id,
    entityLabel: user.name,
    before: { isSuspended: false },
    after: { isSuspended: true, suspensionReason: user.suspensionReason },
    message: `Suspended ${user.role} account "${user.name}": ${user.suspensionReason}`,
    req,
  });

  const io = req.app.get('io');
  if (io) io.to(String(user._id)).emit('account:suspended', { reason: user.suspensionReason });

  res.json({ success: true, message: 'User suspended successfully', data: user });
});

// @desc   Reactivate a previously suspended/inactive user account
// @route  PATCH /api/admin/users/:id/activate
const activateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');

  user.isSuspended = false;
  user.isBlocked = false;
  user.isActive = true;
  user.suspensionReason = undefined;
  user.blockedReason = undefined;
  await user.save();

  await Notification.create({
    recipient: user._id,
    type: 'system',
    title: 'Your account has been reactivated',
    message: 'An administrator has reactivated your account — you can use SmartFood AI again.',
    templateKey: 'accountReactivated',
    priority: 'high',
  });

  await recordAudit({
    actor: req.user,
    action: 'user_activated',
    entityType: user.role === 'donor' ? 'donor' : user.role,
    entityId: user._id,
    entityLabel: user.name,
    before: { isSuspended: true },
    after: { isSuspended: false, isActive: true },
    message: `Reactivated ${user.role} account "${user.name}"`,
    req,
  });

  const io = req.app.get('io');
  if (io) io.to(String(user._id)).emit('account:activated', {});

  res.json({ success: true, message: 'User activated successfully', data: user });
});

// @desc   Change a user's role (donor / ngo / volunteer only — admin excluded)
// @route  PATCH /api/admin/users/:id/role
const changeUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!ROLES.includes(role) || role === 'admin') throw new ApiError(400, 'Invalid role');

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') throw new ApiError(400, 'Admin accounts cannot have their role changed here');

  const beforeRole = user.role;
  if (beforeRole === role) throw new ApiError(400, `User already has the "${role}" role`);

  user.role = role;
  // Mirrors the User model's own default-on-create rule (ngo -> pending, else not_required)
  // so a role change puts the account through the same approval gate a fresh signup would.
  user.approvalStatus = role === 'ngo' ? 'pending' : 'not_required';
  user.approvalNote = undefined;
  await user.save();

  await Notification.create({
    recipient: user._id,
    type: 'system',
    title: 'Your account role has changed',
    message: `An administrator changed your account role from "${beforeRole}" to "${role}".`,
    templateKey: 'roleChanged',
    data: { beforeRole, role },
    priority: 'high',
  });

  await recordAudit({
    actor: req.user,
    action: 'user_role_changed',
    entityType: role === 'donor' ? 'donor' : role,
    entityId: user._id,
    entityLabel: user.name,
    before: { role: beforeRole },
    after: { role, approvalStatus: user.approvalStatus },
    message: `Changed role of "${user.name}" from "${beforeRole}" to "${role}"`,
    req,
  });

  const io = req.app.get('io');
  if (io) io.to(String(user._id)).emit('account:role_changed', { role });

  res.json({ success: true, message: 'User role updated successfully', data: user });
});

// @desc   Set a user's unified account status (the Admin Users/NGOs/Volunteers
//         table's status dropdown) — validates the transition against
//         ALLOWED_TRANSITIONS, then updates whichever underlying fields
//         (isActive/isSuspended/isBlocked/approvalStatus/ngoProfile.isVerified/
//         volunteerProfile.availabilityStatus) that status implies.
// @route  PATCH /api/admin/users/:id/status
const updateUserStatus = asyncHandler(async (req, res) => {
  const { status, reason } = req.body;

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') throw new ApiError(400, 'Admin accounts cannot be edited here');
  if (String(user._id) === String(req.user._id)) throw new ApiError(400, 'You cannot change your own account status');

  const roleOptions = ROLE_STATUS_OPTIONS[user.role];
  if (!roleOptions || !roleOptions.includes(status)) {
    throw new ApiError(400, `"${status}" is not a valid status for a ${user.role}`);
  }

  const before = deriveAccountStatus(user);
  if (before === status) throw new ApiError(400, `Account is already "${status}"`);

  const allowedNext = ALLOWED_TRANSITIONS[before] || [];
  if (!allowedNext.includes(status)) {
    throw new ApiError(400, `Cannot change status from "${before}" to "${status}" — reactivate to "active" first`);
  }

  // Reset the lifecycle flags, then apply only what the target status implies —
  // avoids a stale isSuspended/isBlocked flag lingering after a reactivation.
  user.isBlocked = false;
  user.isSuspended = false;
  user.isActive = true;

  switch (status) {
    case 'blocked':
      user.isBlocked = true;
      user.blockedReason = reason?.trim() || 'Blocked by an administrator';
      break;
    case 'suspended':
      user.isSuspended = true;
      user.suspensionReason = reason?.trim() || 'Suspended by an administrator';
      break;
    case 'inactive':
      user.isActive = false;
      break;
    case 'pending':
      user.approvalStatus = 'pending';
      break;
    case 'verified':
      user.approvalStatus = 'approved';
      user.set('ngoProfile.isVerified', true);
      break;
    case 'available':
    case 'busy':
    case 'offline':
      user.set('volunteerProfile.availabilityStatus', status);
      user.set('volunteerProfile.isAvailable', status === 'available');
      break;
    case 'active':
    default:
      if (user.role === 'ngo' && user.approvalStatus === 'pending') user.approvalStatus = 'approved';
      break;
  }

  await user.save();

  await Notification.create({
    recipient: user._id,
    type: 'system',
    title: 'Your account status changed',
    message: `An administrator changed your account status from "${before}" to "${status}".`,
    templateKey: 'accountStatusChanged',
    data: { before, status },
    priority: status === 'blocked' || status === 'suspended' ? 'urgent' : 'normal',
  });

  await recordAudit({
    actor: req.user,
    action: 'user_status_changed',
    entityType: user.role === 'donor' ? 'donor' : user.role,
    entityId: user._id,
    entityLabel: user.name,
    before: { status: before },
    after: { status },
    message: `Changed status of "${user.name}" (${user.role}) from "${before}" to "${status}"`,
    req,
  });

  const io = req.app.get('io');
  if (io) {
    io.to(String(user._id)).emit('account:status_changed', { status });
    // Global broadcast (not room-scoped) — mirrors the donation/delivery admin
    // sync events, since not every admin view's socket joins the 'admins' room.
    io.emit('admin:user_status_updated', {
      id: user._id,
      status,
      isActive: user.isActive,
      isSuspended: user.isSuspended,
      isBlocked: user.isBlocked,
      approvalStatus: user.approvalStatus,
      ngoProfile: { isVerified: user.ngoProfile?.isVerified },
      volunteerProfile: { availabilityStatus: user.volunteerProfile?.availabilityStatus, isAvailable: user.volunteerProfile?.isAvailable },
    });
  }

  res.json({ success: true, message: 'Status updated successfully', data: user });
});

// @desc   Permanently delete a user account
// @route  DELETE /api/admin/users/:id
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') throw new ApiError(400, 'Admin accounts cannot be deleted');
  if (String(user._id) === String(req.user._id)) throw new ApiError(400, 'You cannot delete your own account');

  const snapshot = { name: user.name, email: user.email, role: user.role };
  await user.deleteOne();

  await recordAudit({
    actor: req.user,
    action: 'user_deleted',
    entityType: snapshot.role === 'donor' ? 'donor' : snapshot.role,
    entityId: user._id,
    entityLabel: snapshot.name,
    before: snapshot,
    after: null,
    message: `Deleted ${snapshot.role} account "${snapshot.name}" (${snapshot.email})`,
    req,
  });

  res.json({ success: true, message: 'User deleted successfully', data: { id: user._id } });
});

// ---------------------------------------------------------------------------
// NGO Management
// ---------------------------------------------------------------------------

// @desc   List NGOs with live capacity & demand (active assignment) figures
// @route  GET /api/admin/ngos
const getNgos = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginationOf(req);

  const filter = { role: 'ngo' };
  if (req.query.status === 'suspended') filter.isSuspended = true;
  else if (req.query.status && APPROVAL_STATUSES.includes(req.query.status)) filter.approvalStatus = req.query.status;

  if (req.query.search) {
    const re = new RegExp(escapeRegExp(req.query.search.trim()), 'i');
    filter.$or = [{ name: re }, { email: re }, { 'ngoProfile.organizationName': re }];
  }

  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  const ngoIds = items.map((n) => n._id);
  const activeAssignments = await Donation.aggregate([
    { $match: { assignedNgo: { $in: ngoIds }, status: { $nin: TERMINAL_STATUSES } } },
    { $group: { _id: '$assignedNgo', count: { $sum: 1 } } },
  ]);
  const activeMap = new Map(activeAssignments.map((a) => [String(a._id), a.count]));

  const enriched = items.map((ngo) => {
    const capacity = ngo.ngoProfile?.capacity || 0;
    const demand = activeMap.get(String(ngo._id)) || 0;
    return {
      ...ngo.toJSON(),
      capacity,
      activeAssignments: demand,
      utilizationPercent: capacity > 0 ? Math.round((demand / capacity) * 100) : null,
    };
  });

  res.json({
    success: true,
    message: 'NGOs fetched successfully',
    data: { items: enriched, pagination: buildPagination(page, limit, total) },
  });
});

const findNgo = async (id) => {
  const ngo = await User.findOne({ _id: id, role: 'ngo' });
  if (!ngo) throw new ApiError(404, 'NGO not found');
  return ngo;
};

// @desc   Approve a pending NGO application
// @route  PATCH /api/admin/ngos/:id/approve
const approveNgo = asyncHandler(async (req, res) => {
  const ngo = await findNgo(req.params.id);
  const before = ngo.approvalStatus;

  ngo.approvalStatus = 'approved';
  ngo.approvalNote = req.body.note?.trim() || undefined;
  ngo.isSuspended = false;
  await ngo.save();

  await Notification.create({
    recipient: ngo._id,
    type: 'account_approval',
    title: 'Your NGO account has been approved',
    message: 'Welcome aboard! You can now browse available donations and manage delivery requests.',
    templateKey: 'ngoApproved',
    priority: 'high',
  });

  await recordAudit({
    actor: req.user,
    action: 'ngo_approved',
    entityType: 'ngo',
    entityId: ngo._id,
    entityLabel: ngo.ngoProfile?.organizationName || ngo.name,
    before: { approvalStatus: before },
    after: { approvalStatus: 'approved' },
    message: `Approved NGO "${ngo.ngoProfile?.organizationName || ngo.name}"`,
    req,
  });

  const io = req.app.get('io');
  if (io) io.to(String(ngo._id)).emit('account:approved', {});

  // Send approval email (non-blocking)
  const tpl = emailTemplates.ngoApproved({
    name: ngo.name,
    organizationName: ngo.ngoProfile?.organizationName || ngo.name,
  });
  sendEmail({ to: ngo.email, ...tpl, type: 'ngoApproved' }).catch(() => {});

  res.json({ success: true, message: 'NGO approved successfully', data: ngo });
});

// @desc   Reject an NGO application
// @route  PATCH /api/admin/ngos/:id/reject
const rejectNgo = asyncHandler(async (req, res) => {
  const ngo = await findNgo(req.params.id);
  const before = ngo.approvalStatus;

  ngo.approvalStatus = 'rejected';
  ngo.approvalNote = req.body.note?.trim() || 'Application rejected by an administrator';
  await ngo.save();

  await Notification.create({
    recipient: ngo._id,
    type: 'account_approval',
    title: 'Your NGO application was rejected',
    message: ngo.approvalNote,
    templateKey: 'ngoRejected',
    data: { reason: ngo.approvalNote },
    priority: 'urgent',
  });

  await recordAudit({
    actor: req.user,
    action: 'ngo_rejected',
    entityType: 'ngo',
    entityId: ngo._id,
    entityLabel: ngo.ngoProfile?.organizationName || ngo.name,
    before: { approvalStatus: before },
    after: { approvalStatus: 'rejected', approvalNote: ngo.approvalNote },
    message: `Rejected NGO "${ngo.ngoProfile?.organizationName || ngo.name}": ${ngo.approvalNote}`,
    req,
  });

  const io = req.app.get('io');
  if (io) io.to(String(ngo._id)).emit('account:rejected', { reason: ngo.approvalNote });

  // Send rejection email (non-blocking)
  const tpl = emailTemplates.ngoRejected({
    name: ngo.name,
    organizationName: ngo.ngoProfile?.organizationName || ngo.name,
    reason: ngo.approvalNote,
  });
  sendEmail({ to: ngo.email, ...tpl, type: 'ngoRejected' }).catch(() => {});

  res.json({ success: true, message: 'NGO rejected successfully', data: ngo });
});

// @desc   Suspend an NGO account (alias over the generic user-suspend action,
//         kept as its own route so the NGO Management screen reads naturally)
// @route  PATCH /api/admin/ngos/:id/suspend
const suspendNgo = asyncHandler(async (req, res) => {
  req.params.id = (await findNgo(req.params.id))._id.toString();
  return suspendUser(req, res);
});

// @desc   Mark an NGO's identity/registration as verified
// @route  PATCH /api/admin/ngos/:id/verify
const verifyNgo = asyncHandler(async (req, res) => {
  const ngo = await findNgo(req.params.id);
  if (ngo.ngoProfile?.isVerified) throw new ApiError(400, 'This NGO is already verified');

  ngo.set('ngoProfile.isVerified', true);
  await ngo.save();

  await Notification.create({
    recipient: ngo._id,
    type: 'account_approval',
    title: 'Your NGO has been verified',
    message: 'An administrator has verified your organisation details.',
    templateKey: 'ngoVerified',
    priority: 'normal',
  });

  await recordAudit({
    actor: req.user,
    action: 'ngo_verified',
    entityType: 'ngo',
    entityId: ngo._id,
    entityLabel: ngo.ngoProfile?.organizationName || ngo.name,
    before: { 'ngoProfile.isVerified': false },
    after: { 'ngoProfile.isVerified': true },
    message: `Marked NGO "${ngo.ngoProfile?.organizationName || ngo.name}" as verified`,
    req,
  });

  const io = req.app.get('io');
  if (io) io.to(String(ngo._id)).emit('account:verified', {});

  res.json({ success: true, message: 'NGO marked as verified', data: ngo });
});

// ---------------------------------------------------------------------------
// Volunteer Management
// ---------------------------------------------------------------------------

// @desc   List volunteers with live rating / delivery-load figures
// @route  GET /api/admin/volunteers
const getVolunteers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginationOf(req);

  const filter = { role: 'volunteer' };
  if (req.query.status === 'suspended') filter.isSuspended = true;
  else if (req.query.status && APPROVAL_STATUSES.includes(req.query.status)) filter.approvalStatus = req.query.status;

  if (req.query.search) {
    const re = new RegExp(escapeRegExp(req.query.search.trim()), 'i');
    filter.$or = [{ name: re }, { email: re }];
  }

  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  const volunteerIds = items.map((v) => v._id);
  const activeCounts = await Delivery.aggregate([
    { $match: { volunteer: { $in: volunteerIds }, status: { $in: ACTIVE_DELIVERY_STATUSES } } },
    { $group: { _id: '$volunteer', count: { $sum: 1 } } },
  ]);
  const activeMap = new Map(activeCounts.map((a) => [String(a._id), a.count]));

  const enriched = items.map((volunteer) => ({
    ...volunteer.toJSON(),
    rating: volunteer.volunteerProfile?.rating || 0,
    completedDeliveries: volunteer.volunteerProfile?.completedDeliveries || 0,
    activeDeliveries: activeMap.get(String(volunteer._id)) || 0,
  }));

  res.json({
    success: true,
    message: 'Volunteers fetched successfully',
    data: { items: enriched, pagination: buildPagination(page, limit, total) },
  });
});

// @desc   Real-time location + active delivery for a single volunteer (Track Volunteer)
// @route  GET /api/admin/volunteers/:id/track
const trackVolunteer = asyncHandler(async (req, res) => {
  const volunteer = await User.findOne({ _id: req.params.id, role: 'volunteer' }).select(
    'name email location volunteerProfile isSuspended isActive'
  );
  if (!volunteer) throw new ApiError(404, 'Volunteer not found');

  const activeDelivery = await Delivery.findOne({ volunteer: volunteer._id, status: { $in: ACTIVE_DELIVERY_STATUSES } })
    .populate('donation', 'foodName estimatedMeals category')
    .populate('ngo', 'name ngoProfile.organizationName')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    message: 'Volunteer location fetched successfully',
    data: {
      volunteer: {
        id: volunteer._id,
        name: volunteer.name,
        location: volunteer.location,
        vehicleType: volunteer.volunteerProfile?.vehicleType,
        isAvailable: volunteer.volunteerProfile?.isAvailable,
        rating: volunteer.volunteerProfile?.rating || 0,
        completedDeliveries: volunteer.volunteerProfile?.completedDeliveries || 0,
        isSuspended: volunteer.isSuspended,
        isActive: volunteer.isActive,
      },
      activeDelivery: activeDelivery
        ? {
            id: activeDelivery._id,
            status: activeDelivery.status,
            liveLocation: activeDelivery.liveLocation,
            pickupLocation: activeDelivery.pickupLocation,
            dropoffLocation: activeDelivery.dropoffLocation,
            lastLocationUpdate: activeDelivery.lastLocationUpdate,
            donation: activeDelivery.donation,
            ngo: activeDelivery.ngo,
          }
        : null,
    },
  });
});

// ---------------------------------------------------------------------------
// Donation & Delivery Monitoring
// ---------------------------------------------------------------------------

// @desc   Live donation table — Donor / NGO / Volunteer / Food / Quantity / Status / Priority / ETA
// @route  GET /api/admin/donations
const getDonationsMonitor = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginationOf(req);

  const filter = {};
  if (req.query.status && Donation.ALL_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (req.query.search) {
    filter.foodName = new RegExp(escapeRegExp(req.query.search.trim()), 'i');
  }

  const [items, total] = await Promise.all([
    Donation.find(filter)
      .populate('donor', 'name email donorProfile.organizationName')
      .populate('assignedNgo', 'name ngoProfile.organizationName')
      .populate('assignedVolunteer', 'name volunteerProfile.vehicleType')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Donation.countDocuments(filter),
  ]);

  const donationIds = items.map((d) => d._id);
  const deliveries = await Delivery.find({ donation: { $in: donationIds } }).select(
    'donation status liveLocation dropoffLocation lastLocationUpdate'
  );
  const deliveryMap = new Map(deliveries.map((d) => [String(d.donation), d]));

  const enriched = items.map((donation) => {
    const urgency = scoreExpiryUrgency(donation.expiryTime);
    const delivery = deliveryMap.get(String(donation._id));

    let etaMinutes = null;
    if (delivery?.liveLocation && hasRealLocation(delivery.liveLocation) && ACTIVE_DELIVERY_STATUSES.includes(delivery.status)) {
      const distanceKm = distanceKmBetween(delivery.liveLocation, delivery.dropoffLocation);
      etaMinutes = Math.max(1, Math.round((distanceKm / speedFor(donation.assignedVolunteer?.volunteerProfile?.vehicleType)) * 60));
    }

    return {
      id: donation._id,
      foodName: donation.foodName,
      quantity: donation.quantity,
      estimatedMeals: donation.estimatedMeals,
      category: donation.category,
      status: donation.status,
      priority: expiryRiskLabel(urgency),
      etaMinutes,
      expiryTime: donation.expiryTime,
      createdAt: donation.createdAt,
      donor: donation.donor,
      ngo: donation.assignedNgo,
      volunteer: donation.assignedVolunteer,
    };
  });

  res.json({
    success: true,
    message: 'Donations fetched successfully',
    data: { items: enriched, pagination: buildPagination(page, limit, total) },
  });
});

// @desc   Live delivery table — active deliveries, routes, volunteer locations, status
// @route  GET /api/admin/deliveries
const getDeliveriesMonitor = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginationOf(req);

  const filter = {};
  if (req.query.status === 'active') filter.status = { $in: ACTIVE_DELIVERY_STATUSES };
  else if (req.query.status && Delivery.DELIVERY_STATUSES.includes(req.query.status)) filter.status = req.query.status;

  if (req.query.search) {
    const searchRx = new RegExp(req.query.search.trim(), 'i');
    const [donorIds, volIds, donationIds] = await Promise.all([
      User.find({ name: searchRx, role: 'donor' }).select('_id').lean(),
      User.find({ name: searchRx, role: 'volunteer' }).select('_id').lean(),
      Donation.find({ foodName: searchRx }).select('_id').lean(),
    ]);
    filter.$or = [
      { donor: { $in: donorIds.map((u) => u._id) } },
      { volunteer: { $in: volIds.map((u) => u._id) } },
      { donation: { $in: donationIds.map((d) => d._id) } },
    ];
  }

  const [items, total] = await Promise.all([
    Delivery.find(filter)
      .populate('donor', 'name email')
      .populate('ngo', 'name ngoProfile.organizationName')
      .populate('volunteer', 'name volunteerProfile.vehicleType volunteerProfile.rating')
      .populate('donation', 'foodName estimatedMeals category quantity')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Delivery.countDocuments(filter),
  ]);

  const enriched = items.map((delivery) => {
    let distanceRemainingKm = null;
    let etaMinutes = null;

    if (
      delivery.liveLocation &&
      hasRealLocation(delivery.liveLocation) &&
      ACTIVE_DELIVERY_STATUSES.includes(delivery.status)
    ) {
      distanceRemainingKm = round1(distanceKmBetween(delivery.liveLocation, delivery.dropoffLocation));
      etaMinutes = Math.max(1, Math.round((distanceRemainingKm / speedFor(delivery.volunteer?.volunteerProfile?.vehicleType)) * 60));
    }

    return {
      id: delivery._id,
      status: delivery.status,
      donor: delivery.donor,
      ngo: delivery.ngo,
      volunteer: delivery.volunteer,
      donation: delivery.donation,
      pickupLocation: delivery.pickupLocation,
      dropoffLocation: delivery.dropoffLocation,
      liveLocation: delivery.liveLocation,
      lastLocationUpdate: delivery.lastLocationUpdate,
      route: delivery.route,
      timestamps: delivery.timestamps_,
      distanceRemainingKm,
      etaMinutes,
      createdAt: delivery.createdAt,
    };
  });

  res.json({
    success: true,
    message: 'Deliveries fetched successfully',
    data: { items: enriched, pagination: buildPagination(page, limit, total) },
  });
});

// Mirrors volunteerController.js's DELIVERY_TO_DONATION_STATUS — Delivery.status
// and Donation.status use different vocabularies for the same lifecycle, so an
// admin override on one is reflected on the other using the same mapping.
const DELIVERY_TO_DONATION_STATUS = {
  assigned: 'volunteer_assigned',
  picked_up: 'picked_up',
  on_the_way: 'in_transit',
  delivered: 'delivered',
  cancelled: 'cancelled',
};

// @desc   Manually override a donation's status (admin correction tool)
// @route  PATCH /api/admin/donations/:id/status
const updateDonationStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;

  const donation = await Donation.findById(req.params.id);
  if (!donation) throw new ApiError(404, 'Donation not found');
  if (donation.status === status) throw new ApiError(400, `Donation is already "${status}"`);

  const before = donation.status;
  donation.status = status;
  donation.$locals.statusChangedBy = req.user._id;
  donation.$locals.statusChangeNote = note?.trim() || undefined;
  await donation.save();

  const recipients = [donation.donor, donation.assignedNgo, donation.assignedVolunteer].filter(Boolean);
  if (recipients.length) {
    await Notification.insertMany(
      recipients.map((recipient) => ({
        recipient,
        type: 'status_update',
        title: 'Donation status updated',
        message: `An administrator changed "${donation.foodName}" from "${before}" to "${status}".`,
        relatedDonation: donation._id,
        priority: 'normal',
      }))
    );
  }

  await recordAudit({
    actor: req.user,
    action: 'donation_status_changed',
    entityType: 'donation',
    entityId: donation._id,
    entityLabel: donation.foodName,
    before: { status: before },
    after: { status, note: donation.$locals.statusChangeNote },
    message: `Changed donation "${donation.foodName}" status from "${before}" to "${status}"`,
    req,
  });

  const io = req.app.get('io');
  if (io) {
    const payload = { donationId: donation._id, status: donation.status };
    recipients.forEach((recipient) => io.to(String(recipient)).emit('donation:status', payload));
    // Global broadcast (like volunteer:location_update/stats:update) rather than
    // room-scoped — the Deliveries/Donations admin views don't all join the
    // 'admins' room on their sockets, so this is what actually reaches them.
    io.emit('admin:donation_updated', { id: donation._id, status: donation.status });
    io.emit('stats:update', { reason: 'admin:donation_status' });
  }

  res.json({ success: true, message: 'Donation status updated successfully', data: { id: donation._id, status: donation.status } });
});

// @desc   Manually override a delivery's status (admin correction tool) —
//         also syncs the linked Donation's status via the same mapping the
//         volunteer-driven flow uses, so both stay consistent.
// @route  PATCH /api/admin/deliveries/:id/status
const updateDeliveryStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;

  const delivery = await Delivery.findById(req.params.id);
  if (!delivery) throw new ApiError(404, 'Delivery not found');
  if (delivery.status === status) throw new ApiError(400, `Delivery is already "${status}"`);

  const before = delivery.status;
  delivery.status = status;
  await delivery.save();

  const mappedDonationStatus = DELIVERY_TO_DONATION_STATUS[status];
  if (mappedDonationStatus) {
    const donation = await Donation.findById(delivery.donation);
    if (donation && donation.status !== mappedDonationStatus) {
      donation.status = mappedDonationStatus;
      donation.$locals.statusChangedBy = req.user._id;
      donation.$locals.statusChangeNote = note?.trim() || 'Synced from a delivery status change by an administrator';
      await donation.save();
    }
  }

  const recipients = [delivery.donor, delivery.ngo, delivery.volunteer].filter(Boolean);
  await Notification.insertMany(
    recipients.map((recipient) => ({
      recipient,
      type: 'status_update',
      title: 'Delivery status updated',
      message: `An administrator changed a delivery from "${before}" to "${status}".`,
      relatedDelivery: delivery._id,
      priority: 'normal',
    }))
  );

  await recordAudit({
    actor: req.user,
    action: 'delivery_status_changed',
    entityType: 'delivery',
    entityId: delivery._id,
    entityLabel: String(delivery._id),
    before: { status: before },
    after: { status, note: note?.trim() || undefined },
    message: `Changed delivery "${delivery._id}" status from "${before}" to "${status}"`,
    req,
  });

  const io = req.app.get('io');
  if (io) {
    const payload = { deliveryId: delivery._id, donationId: delivery.donation, status: delivery.status };
    recipients.forEach((recipient) => io.to(String(recipient)).emit('delivery:status', payload));
    io.emit('admin:delivery_updated', { id: delivery._id, status: delivery.status });
    io.emit('stats:update', { reason: 'admin:delivery_status' });
  }

  res.json({ success: true, message: 'Delivery status updated successfully', data: { id: delivery._id, status: delivery.status } });
});

// ---------------------------------------------------------------------------
// Live Map Center
// ---------------------------------------------------------------------------

// @desc   Snapshot of every real, located donor / NGO / volunteer plus active
//         deliveries — the frontend polls this every 10s for the live map.
// @route  GET /api/admin/live-map
const ONLINE_THRESHOLD_MS = 30 * 60 * 1000; // 30 minutes

const getLiveMap = asyncHandler(async (req, res) => {
  const [donorDocs, ngoDocs, volunteerDocs, activeDeliveries, { items: hungerPredictions }] = await Promise.all([
    User.find({ role: 'donor' }).select('name location donorProfile.organizationName lastSeen').limit(300),
    User.find({ role: 'ngo', approvalStatus: 'approved' })
      .select('name location ngoProfile.organizationName ngoProfile.capacity lastSeen')
      .limit(300),
    User.find({ role: 'volunteer', approvalStatus: 'approved' })
      .select('name location volunteerProfile.vehicleType volunteerProfile.isAvailable lastSeen')
      .limit(300),
    Delivery.find({ status: { $in: ACTIVE_DELIVERY_STATUSES } })
      .select('status pickupLocation dropoffLocation liveLocation lastLocationUpdate')
      .populate('donor', 'name')
      .populate('ngo', 'name')
      .populate('volunteer', 'name')
      .populate('donation', 'foodName')
      .limit(300),
    hungerPredictionService.getLatest(),
  ]);

  const now = Date.now();

  const toMapPoint = (user, extra) => ({
    id: user._id,
    name: user.name,
    location: user.location,
    lastSeen: user.lastSeen,
    isOnline: user.lastSeen ? now - new Date(user.lastSeen).getTime() < ONLINE_THRESHOLD_MS : false,
    ...extra,
  });

  res.json({
    success: true,
    message: 'Live map data fetched successfully',
    data: {
      donors: donorDocs.filter((d) => hasRealLocation(d.location)).map((d) => toMapPoint(d, { organizationName: d.donorProfile?.organizationName })),
      ngos: ngoDocs
        .filter((n) => hasRealLocation(n.location))
        .map((n) => toMapPoint(n, { organizationName: n.ngoProfile?.organizationName, capacity: n.ngoProfile?.capacity || 0 })),
      volunteers: volunteerDocs
        .filter((v) => hasRealLocation(v.location))
        .map((v) =>
          toMapPoint(v, { vehicleType: v.volunteerProfile?.vehicleType, isAvailable: v.volunteerProfile?.isAvailable })
        ),
      activeDeliveries: activeDeliveries.map((d) => ({
        id: d._id,
        status: d.status,
        pickupLocation: d.pickupLocation,
        dropoffLocation: d.dropoffLocation,
        liveLocation: hasRealLocation(d.liveLocation) ? d.liveLocation : null,
        lastLocationUpdate: d.lastLocationUpdate,
        donor: d.donor,
        ngo: d.ngo,
        volunteer: d.volunteer,
        donation: d.donation,
      })),
      hungerHotspots: hungerPredictions
        .filter((p) => Array.isArray(p.coordinates) && p.coordinates.length === 2 && p.coordinates.some((c) => c !== 0))
        .map((p) => ({
          ngoId: p.ngoRef,
          location: { type: 'Point', coordinates: p.coordinates },
          riskScore: p.riskScore,
          regionLabel: p.regionLabel,
          predictedMealsNeeded: p.predictedMealsNeeded,
          demandTrend: p.demandTrend,
        })),
      generatedAt: new Date().toISOString(),
    },
  });
});

// ---------------------------------------------------------------------------
// Live Presence (Command Center)
// ---------------------------------------------------------------------------

// @desc   Snapshot of currently-connected sockets by role, for the admin
//         Command Center's live counters (live updates arrive via the
//         'presence:update' socket event broadcast from server.js).
//         Also returns DB totals so the UI can show "X/Y online".
// @route  GET /api/admin/presence
const getPresence = asyncHandler(async (req, res) => {
  const getCounts = req.app.get('getPresenceCounts');
  const counts = getCounts ? getCounts() : { donor: 0, ngo: 0, volunteer: 0, admin: 0, total: 0 };

  const [totalDonors, totalNgos, totalVolunteers] = await Promise.all([
    User.countDocuments({ role: 'donor', isActive: true, isSuspended: false }),
    User.countDocuments({ role: 'ngo', approvalStatus: 'approved', isActive: true, isSuspended: false }),
    User.countDocuments({ role: 'volunteer', approvalStatus: 'approved', isActive: true, isSuspended: false }),
  ]);

  res.json({
    success: true,
    message: 'Presence snapshot fetched successfully',
    data: {
      ...counts,
      totals: { donor: totalDonors, ngo: totalNgos, volunteer: totalVolunteers },
    },
  });
});

// ---------------------------------------------------------------------------
// AI Analytics
// ---------------------------------------------------------------------------

// @desc   Hunger Prediction / Demand Forecasting / Donation Trends / Delivery
//         Efficiency / Volunteer Performance — every series is derived from
//         real aggregated MongoDB data (rule-based projections, not random).
// @route  GET /api/admin/analytics
const getAnalytics = asyncHandler(async (req, res) => {
  const months = lastNMonths(6);
  const rangeStart = new Date(months[0].year, months[0].month - 1, 1);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    donationTrendsRaw,
    deliveredMonthlyRaw,
    deliveryDurationRaw,
    deliveryStatusCounts,
    ngoCapacityAgg,
    last30DaysAgg,
    topVolunteers,
    ratingBuckets,
    donationStatusRaw,
    revenueMonthlyRaw,
    revenueByPurposeRaw,
    geographicRaw,
    cohortUsersRaw,
    demandForecastResult,
  ] = await Promise.all([
    Donation.aggregate([
      { $match: { createdAt: { $gte: rangeStart } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          donations: { $sum: 1 },
          meals: { $sum: '$estimatedMeals' },
        },
      },
    ]),
    Donation.aggregate([
      { $match: { status: 'delivered', deliveredAt: { $gte: rangeStart } } },
      {
        $group: {
          _id: { year: { $year: '$deliveredAt' }, month: { $month: '$deliveredAt' } },
          mealsDelivered: { $sum: '$estimatedMeals' },
        },
      },
    ]),
    Delivery.aggregate([
      { $match: { status: 'delivered', 'timestamps_.deliveredAt': { $gte: rangeStart } } },
      {
        $project: {
          year: { $year: '$timestamps_.deliveredAt' },
          month: { $month: '$timestamps_.deliveredAt' },
          durationMinutes: { $divide: [{ $subtract: ['$timestamps_.deliveredAt', '$timestamps_.assignedAt'] }, 60000] },
        },
      },
      {
        $group: {
          _id: { year: '$year', month: '$month' },
          avgDurationMinutes: { $avg: '$durationMinutes' },
          deliveries: { $sum: 1 },
        },
      },
    ]),
    Delivery.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    User.aggregate([
      { $match: { role: 'ngo', approvalStatus: 'approved' } },
      { $group: { _id: null, totalCapacity: { $sum: '$ngoProfile.capacity' }, ngoCount: { $sum: 1 } } },
    ]),
    Donation.aggregate([
      { $match: { status: 'delivered', deliveredAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: null, mealsDelivered30d: { $sum: '$estimatedMeals' } } },
    ]),
    User.find({ role: 'volunteer', approvalStatus: 'approved' })
      .select('name volunteerProfile.rating volunteerProfile.completedDeliveries volunteerProfile.rewardsPoints')
      .sort({ 'volunteerProfile.completedDeliveries': -1 })
      .limit(10),
    User.aggregate([
      { $match: { role: 'volunteer', approvalStatus: 'approved' } },
      {
        $bucket: {
          groupBy: '$volunteerProfile.rating',
          boundaries: [0, 1, 2, 3, 4, 5.01],
          default: 'unrated',
          output: { count: { $sum: 1 } },
        },
      },
    ]),
    Donation.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Payment.aggregate([
      { $match: { status: 'paid', createdAt: { $gte: rangeStart } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          totalAmount: { $sum: '$amount' },
          mealsSponsored: { $sum: '$mealsSponsored' },
          count: { $sum: 1 },
        },
      },
    ]),
    Payment.aggregate([
      { $match: { status: 'paid', createdAt: { $gte: rangeStart } } },
      { $group: { _id: '$purpose', amount: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Donation.aggregate([
      {
        $match: {
          $expr: {
            $or: [
              { $ne: [{ $arrayElemAt: ['$pickupLocation.coordinates', 0] }, 0] },
              { $ne: [{ $arrayElemAt: ['$pickupLocation.coordinates', 1] }, 0] },
            ],
          },
        },
      },
      {
        $group: {
          _id: {
            lng: { $round: [{ $arrayElemAt: ['$pickupLocation.coordinates', 0] }, 1] },
            lat: { $round: [{ $arrayElemAt: ['$pickupLocation.coordinates', 1] }, 1] },
          },
          donations: { $sum: 1 },
          meals: { $sum: '$estimatedMeals' },
          sampleAddress: { $first: '$pickupLocation.address' },
        },
      },
      { $sort: { meals: -1 } },
      { $limit: 8 },
    ]),
    User.find({ createdAt: { $gte: rangeStart } }).select('createdAt lastSeen').lean(),
    demandForecastService.getLatest(),
  ]);

  const donationByMonth = new Map(donationTrendsRaw.map((m) => [monthKey(m._id.year, m._id.month), m]));
  const deliveredByMonth = new Map(deliveredMonthlyRaw.map((m) => [monthKey(m._id.year, m._id.month), m.mealsDelivered]));
  const durationByMonth = new Map(deliveryDurationRaw.map((m) => [monthKey(m._id.year, m._id.month), m]));

  const donationTrends = months.map(({ year, month }) => {
    const entry = donationByMonth.get(monthKey(year, month));
    return { year, month, donations: entry?.donations || 0, meals: entry?.meals || 0 };
  });

  const deliveryEfficiencyMonthly = months.map(({ year, month }) => {
    const entry = durationByMonth.get(monthKey(year, month));
    return {
      year,
      month,
      avgDurationMinutes: entry ? Math.round(entry.avgDurationMinutes) : 0,
      deliveries: entry?.deliveries || 0,
    };
  });

  const totalDailyCapacity = ngoCapacityAgg[0]?.totalCapacity || 0;

  // Hunger Prediction: real NGO-declared daily capacity (= demand they can serve)
  // vs. real meals actually delivered each month -> the unmet-need trend.
  const hungerPredictionTrend = months.map(({ year, month }) => {
    const deliveredMeals = deliveredByMonth.get(monthKey(year, month)) || 0;
    const demandMeals = totalDailyCapacity * daysInMonth(year, month);
    return { year, month, demandMeals, deliveredMeals, gapMeals: Math.max(0, demandMeals - deliveredMeals) };
  });

  const avgDailyDeliveredMeals = round1((last30DaysAgg[0]?.mealsDelivered30d || 0) / 30);
  const estimatedDailyGapMeals = Math.max(0, round1(totalDailyCapacity - avgDailyDeliveredMeals));

  // Demand Forecasting: simple trailing 3-month moving average -> next-month projection
  const last3 = donationTrends.slice(-3);
  const projectedNextMonthMeals = last3.length
    ? Math.round(last3.reduce((sum, m) => sum + m.meals, 0) / last3.length)
    : 0;

  const totalDeliveries = deliveryStatusCounts.reduce((sum, d) => sum + d.count, 0);
  const deliveredCount = deliveryStatusCounts.find((d) => d._id === 'delivered')?.count || 0;
  const cancelledCount = deliveryStatusCounts.find((d) => d._id === 'cancelled')?.count || 0;
  const deliverySuccessRate = totalDeliveries > 0 ? Math.round((deliveredCount / totalDeliveries) * 100) : 0;

  const donationsByStatus = donationStatusRaw.reduce((acc, d) => {
    acc[d._id] = d.count;
    return acc;
  }, {});

  // --- Revenue & Sponsorships -------------------------------------------
  const revenueByMonth = new Map(revenueMonthlyRaw.map((m) => [monthKey(m._id.year, m._id.month), m]));
  const revenueMonthly = months.map(({ year, month }) => {
    const entry = revenueByMonth.get(monthKey(year, month));
    return {
      year,
      month,
      totalAmount: entry?.totalAmount || 0,
      mealsSponsored: entry?.mealsSponsored || 0,
      count: entry?.count || 0,
    };
  });
  const totalRevenue = revenueMonthly.reduce((sum, m) => sum + m.totalAmount, 0);
  const totalMealsSponsored = revenueMonthly.reduce((sum, m) => sum + m.mealsSponsored, 0);

  // --- Cohort Retention ----------------------------------------------------
  const now = new Date();
  const cohorts = months.map(({ year, month }) => {
    const cohortStart = new Date(year, month - 1, 1);
    const cohortEnd = new Date(year, month, 1);
    const usersInCohort = cohortUsersRaw.filter((u) => u.createdAt >= cohortStart && u.createdAt < cohortEnd);
    const size = usersInCohort.length;

    const retention = [];
    for (let offset = 0; offset <= 5; offset += 1) {
      const targetStart = new Date(year, month - 1 + offset, 1);
      if (targetStart > now) {
        retention.push(null);
      } else if (size === 0) {
        retention.push(0);
      } else {
        const activeCount = usersInCohort.filter((u) => u.lastSeen && new Date(u.lastSeen) >= targetStart).length;
        retention.push(round1((activeCount / size) * 100));
      }
    }

    return { year, month, size, retention };
  });

  // --- Geographic Hotspots ---------------------------------------------
  const topRegions = geographicRaw.map((g) => ({
    label: (g.sampleAddress || '').split(',')[0].trim() || 'Unknown',
    lat: g._id.lat,
    lng: g._id.lng,
    donations: g.donations,
    meals: g.meals,
  }));

  // --- Donation Forecast (from demand-forecasting AI service) ----------
  const dfMetrics = demandForecastResult?.model?.metrics || {};
  const forecastByCategory = dfMetrics.forecastByCategory || {};
  const forecastCategories = Object.keys(forecastByCategory);
  const donationForecastWeekly = Array.from({ length: 4 }, (_, i) => {
    const w = i + 1;
    return {
      week: w,
      weekStart: forecastByCategory[forecastCategories[0]]?.weekly?.[i]?.weekStart || null,
      predicted: forecastCategories.reduce((sum, cat) => sum + (forecastByCategory[cat]?.weekly?.[i]?.predicted || 0), 0),
    };
  });
  const donationForecastMonthly = Array.from({ length: 3 }, (_, i) => ({
    month: i + 1,
    predicted: forecastCategories.reduce((sum, cat) => sum + (forecastByCategory[cat]?.monthly?.[i]?.predicted || 0), 0),
  }));

  res.json({
    success: true,
    message: 'Analytics fetched successfully',
    data: {
      donationTrends,
      donationsByStatus,
      demandForecasting: {
        totalDailyCapacityMeals: totalDailyCapacity,
        ngoCount: ngoCapacityAgg[0]?.ngoCount || 0,
        monthly: donationTrends.map(({ year, month, meals }) => ({ year, month, mealsDonated: meals })),
        projectedNextMonthMeals,
      },
      hungerPrediction: {
        totalDailyCapacityMeals: totalDailyCapacity,
        avgDailyDeliveredMeals,
        estimatedDailyGapMeals,
        trend: hungerPredictionTrend,
      },
      deliveryEfficiency: {
        monthly: deliveryEfficiencyMonthly,
        statusBreakdown: deliveryStatusCounts.map((d) => ({ status: d._id, count: d.count })),
        totalDeliveries,
        deliveredCount,
        cancelledCount,
        successRate: deliverySuccessRate,
      },
      volunteerPerformance: {
        topVolunteers: topVolunteers.map((v) => ({
          id: v._id,
          name: v.name,
          rating: v.volunteerProfile?.rating || 0,
          completedDeliveries: v.volunteerProfile?.completedDeliveries || 0,
          rewardsPoints: v.volunteerProfile?.rewardsPoints || 0,
        })),
        ratingDistribution: ratingBuckets.map((b) => ({ bucket: b._id, count: b.count })),
      },
      revenue: {
        monthly: revenueMonthly,
        totalRevenue,
        totalMealsSponsored,
        byPurpose: revenueByPurposeRaw.map((p) => ({ purpose: p._id, amount: p.amount, count: p.count })),
      },
      cohorts: { cohorts },
      geographic: { topRegions },
      donationForecast: {
        status: demandForecastResult?.model?.status || 'untrained',
        categoriesModeled: dfMetrics.categoriesModeled || 0,
        daily: dfMetrics.overallDaily || [],
        weekly: donationForecastWeekly,
        monthly: donationForecastMonthly,
      },
    },
  });
});

// ---------------------------------------------------------------------------
// Audit Logs
// ---------------------------------------------------------------------------

// @desc   Paginated audit trail — User actions, NGO approvals, volunteer
//         assignments, status changes, admin actions
// @route  GET /api/admin/audit-logs
const getAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginationOf(req, 100);

  const filter = {};
  if (req.query.action && AuditLog.AUDIT_ACTIONS.includes(req.query.action)) filter.action = req.query.action;
  if (req.query.entityType && AuditLog.ENTITY_TYPES.includes(req.query.entityType)) filter.entityType = req.query.entityType;
  if (req.query.search) {
    const re = new RegExp(escapeRegExp(req.query.search.trim()), 'i');
    filter.$or = [{ actorName: re }, { entityLabel: re }, { message: re }];
  }

  const [items, total] = await Promise.all([
    AuditLog.find(filter).populate('actor', 'name email role').sort({ createdAt: -1 }).skip(skip).limit(limit),
    AuditLog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    message: 'Audit logs fetched successfully',
    data: { items, pagination: buildPagination(page, limit, total) },
  });
});

// ---------------------------------------------------------------------------
// System Health
// ---------------------------------------------------------------------------

const MONGO_STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];
const toMB = (bytes) => round1(bytes / (1024 * 1024));

// @desc   Live infrastructure metrics — MongoDB / API / Socket.io status,
//         memory, CPU and uptime, all read straight from the running process.
// @route  GET /api/admin/system-health
const getSystemHealth = asyncHandler(async (req, res) => {
  const memory = process.memoryUsage();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const loadAvg = os.loadavg();
  const io = req.app.get('io');

  res.json({
    success: true,
    message: 'System health fetched successfully',
    data: {
      mongo: {
        status: MONGO_STATES[mongoose.connection.readyState] || 'unknown',
        readyState: mongoose.connection.readyState,
        host: mongoose.connection.host,
        name: mongoose.connection.name,
      },
      api: {
        status: 'operational',
        uptimeSeconds: Math.round(process.uptime()),
      },
      socket: {
        status: io ? 'operational' : 'unavailable',
        connectedClients: io?.engine?.clientsCount ?? 0,
      },
      memory: {
        rssMB: toMB(memory.rss),
        heapUsedMB: toMB(memory.heapUsed),
        heapTotalMB: toMB(memory.heapTotal),
        systemTotalMB: toMB(totalMem),
        systemFreeMB: toMB(freeMem),
        systemUsedPercent: Math.round(((totalMem - freeMem) / totalMem) * 100),
      },
      cpu: {
        cores: os.cpus().length,
        loadAvg1m: round1(loadAvg[0]),
        loadAvg5m: round1(loadAvg[1]),
        loadAvg15m: round1(loadAvg[2]),
      },
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

// ---------------------------------------------------------------------------
// Error Logs
// ---------------------------------------------------------------------------

// @desc   Paginated 5xx error log feed (in-app, complements Sentry)
// @route  GET /api/admin/error-logs
const getErrorLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginationOf(req, 100);

  const [items, total] = await Promise.all([
    ErrorLog.find().populate('userId', 'name email role').sort({ createdAt: -1 }).skip(skip).limit(limit),
    ErrorLog.countDocuments(),
  ]);

  res.json({
    success: true,
    message: 'Error logs fetched successfully',
    data: { items, pagination: buildPagination(page, limit, total) },
  });
});

// @desc   Daily 5xx error counts for the last 7 days
// @route  GET /api/admin/error-logs/summary
const getErrorLogsSummary = asyncHandler(async (req, res) => {
  const since = new Date();
  since.setDate(since.getDate() - 6);
  since.setHours(0, 0, 0, 0);

  const agg = await ErrorLog.aggregate([
    { $match: { createdAt: { $gte: since } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
  ]);

  const byDate = new Map(agg.map((a) => [a._id, a.count]));
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    days.push({ date: key, count: byDate.get(key) || 0 });
  }

  res.json({
    success: true,
    message: 'Error log summary fetched successfully',
    data: { days, totalErrors: days.reduce((sum, d) => sum + d.count, 0) },
  });
});

// ---------------------------------------------------------------------------
// Reports (PDF / CSV export)
// ---------------------------------------------------------------------------

const REPORT_TYPES = ['donations', 'deliveries', 'ngos', 'volunteers', 'environmental', 'food_waste', 'ai_accuracy'];

const buildReportData = async (type) => {
  switch (type) {
    case 'donations': {
      const donations = await Donation.find({})
        .populate('donor', 'name email')
        .populate('assignedNgo', 'name')
        .populate('assignedVolunteer', 'name')
        .sort({ createdAt: -1 })
        .limit(1000);
      return {
        title: 'Donations Report',
        columns: [
          { key: 'foodName', label: 'Food Item' },
          { key: 'quantity', label: 'Quantity' },
          { key: 'donor', label: 'Donor' },
          { key: 'ngo', label: 'NGO' },
          { key: 'volunteer', label: 'Volunteer' },
          { key: 'status', label: 'Status' },
          { key: 'estimatedMeals', label: 'Est. Meals' },
          { key: 'createdAt', label: 'Created' },
        ],
        rows: donations.map((d) => ({
          foodName: d.foodName,
          quantity: `${d.quantity?.value ?? ''} ${d.quantity?.unit ?? ''}`.trim(),
          donor: d.donor?.name || '—',
          ngo: d.assignedNgo?.name || '—',
          volunteer: d.assignedVolunteer?.name || '—',
          status: d.status,
          estimatedMeals: d.estimatedMeals,
          createdAt: d.createdAt.toISOString(),
        })),
      };
    }
    case 'deliveries': {
      const deliveries = await Delivery.find({})
        .populate('donor', 'name')
        .populate('ngo', 'name')
        .populate('volunteer', 'name')
        .populate('donation', 'foodName')
        .sort({ createdAt: -1 })
        .limit(1000);
      return {
        title: 'Deliveries Report',
        columns: [
          { key: 'foodName', label: 'Food Item' },
          { key: 'donor', label: 'Donor' },
          { key: 'ngo', label: 'NGO' },
          { key: 'volunteer', label: 'Volunteer' },
          { key: 'status', label: 'Status' },
          { key: 'assignedAt', label: 'Assigned' },
          { key: 'deliveredAt', label: 'Delivered' },
        ],
        rows: deliveries.map((d) => ({
          foodName: d.donation?.foodName || '—',
          donor: d.donor?.name || '—',
          ngo: d.ngo?.name || '—',
          volunteer: d.volunteer?.name || '—',
          status: d.status,
          assignedAt: d.timestamps_?.assignedAt?.toISOString() || '—',
          deliveredAt: d.timestamps_?.deliveredAt?.toISOString() || '—',
        })),
      };
    }
    case 'ngos': {
      const ngos = await User.find({ role: 'ngo' }).sort({ createdAt: -1 }).limit(1000);
      return {
        title: 'NGOs Report',
        columns: [
          { key: 'name', label: 'NGO Name' },
          { key: 'organizationName', label: 'Organisation' },
          { key: 'email', label: 'Email' },
          { key: 'approvalStatus', label: 'Status' },
          { key: 'capacity', label: 'Capacity (meals/day)' },
          { key: 'mealsDistributed', label: 'Meals Distributed' },
          { key: 'rating', label: 'Rating' },
        ],
        rows: ngos.map((n) => ({
          name: n.name,
          organizationName: n.ngoProfile?.organizationName || '—',
          email: n.email,
          approvalStatus: n.approvalStatus,
          capacity: n.ngoProfile?.capacity || 0,
          mealsDistributed: n.ngoProfile?.mealsDistributed || 0,
          rating: n.ngoProfile?.rating || 0,
        })),
      };
    }
    case 'volunteers': {
      const volunteers = await User.find({ role: 'volunteer' }).sort({ createdAt: -1 }).limit(1000);
      return {
        title: 'Volunteers Report',
        columns: [
          { key: 'name', label: 'Name' },
          { key: 'email', label: 'Email' },
          { key: 'approvalStatus', label: 'Status' },
          { key: 'vehicleType', label: 'Vehicle' },
          { key: 'completedDeliveries', label: 'Completed Deliveries' },
          { key: 'rating', label: 'Rating' },
          { key: 'rewardsPoints', label: 'Reward Points' },
        ],
        rows: volunteers.map((v) => ({
          name: v.name,
          email: v.email,
          approvalStatus: v.approvalStatus,
          vehicleType: v.volunteerProfile?.vehicleType || '—',
          completedDeliveries: v.volunteerProfile?.completedDeliveries || 0,
          rating: v.volunteerProfile?.rating || 0,
          rewardsPoints: v.volunteerProfile?.rewardsPoints || 0,
        })),
      };
    }
    case 'environmental': {
      // Monthly breakdown of environmental impact over the last 12 months
      const twelveMonthsAgo = new Date();
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

      const monthly = await Donation.aggregate([
        { $match: { status: 'delivered', createdAt: { $gte: twelveMonthsAgo } } },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            meals: { $sum: '$estimatedMeals' },
            donations: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]);

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return {
        title: 'Environmental Impact Report',
        columns: [
          { key: 'period', label: 'Month', width: 14 },
          { key: 'donations', label: 'Donations', width: 14 },
          { key: 'meals', label: 'Meals Served', width: 16 },
          { key: 'co2', label: 'CO₂ Prevented (kg)', width: 22 },
          { key: 'water', label: 'Water Saved (L)', width: 18 },
          { key: 'families', label: 'Families Helped', width: 18 },
          { key: 'foodWasteKg', label: 'Food Waste Saved (kg)', width: 22 },
        ],
        rows: monthly.map((m) => {
          const meals = m.meals || 0;
          return {
            period: `${monthNames[m._id.month - 1]} ${m._id.year}`,
            donations: m.donations,
            meals,
            co2: (meals * 0.5).toFixed(1),
            water: meals * 200,
            families: Math.round(meals / 4),
            foodWasteKg: (meals * 0.35).toFixed(1),
          };
        }),
      };
    }

    case 'food_waste': {
      const twelveMonthsAgo = new Date();
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

      const monthly = await Donation.aggregate([
        { $match: { createdAt: { $gte: twelveMonthsAgo } } },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            total: { $sum: 1 },
            delivered: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
            cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
            expired: { $sum: { $cond: [{ $eq: ['$status', 'expired'] }, 1, 0] } },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]);

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return {
        title: 'Food Waste Report',
        columns: [
          { key: 'period', label: 'Month', width: 14 },
          { key: 'total', label: 'Total Donations', width: 18 },
          { key: 'delivered', label: 'Delivered', width: 14 },
          { key: 'cancelled', label: 'Cancelled', width: 14 },
          { key: 'expired', label: 'Expired', width: 14 },
          { key: 'wasted', label: 'Total Wasted', width: 16 },
          { key: 'wasteRate', label: 'Waste Rate %', width: 16 },
        ],
        rows: monthly.map((m) => {
          const wasted = (m.cancelled || 0) + (m.expired || 0);
          const wasteRate = m.total > 0 ? ((wasted / m.total) * 100).toFixed(1) : '0.0';
          return {
            period: `${monthNames[m._id.month - 1]} ${m._id.year}`,
            total: m.total,
            delivered: m.delivered || 0,
            cancelled: m.cancelled || 0,
            expired: m.expired || 0,
            wasted,
            wasteRate: `${wasteRate}%`,
          };
        }),
      };
    }

    case 'ai_accuracy': {
      const models = await AIModel.find({}).sort({ modelId: 1 });
      const confidenceMap = {
        hunger_prediction: 0.72,
        demand_forecast: 0.78,
        waste_risk: 0.82,
        delivery_eta: 0.80,
        route_optimization: 0.78,
      };
      return {
        title: 'AI Model Accuracy Report',
        columns: [
          { key: 'modelId', label: 'Model ID', width: 24 },
          { key: 'displayName', label: 'Model Name', width: 28 },
          { key: 'status', label: 'Status', width: 14 },
          { key: 'accuracy', label: 'Accuracy %', width: 16 },
          { key: 'confidence', label: 'Confidence Score', width: 18 },
          { key: 'dataPoints', label: 'Data Points', width: 14 },
          { key: 'lastTrained', label: 'Last Trained', width: 22 },
          { key: 'version', label: 'Version', width: 10 },
        ],
        rows: models.map((m) => ({
          modelId: m.modelId,
          displayName: m.displayName,
          status: m.status,
          accuracy: m.accuracy ? `${m.accuracy.toFixed(1)}%` : 'N/A',
          confidence: confidenceMap[m.modelId] ? (confidenceMap[m.modelId] * 100).toFixed(0) + '%' : 'N/A',
          dataPoints: m.dataPointsUsed || 0,
          lastTrained: m.lastTrainedAt ? m.lastTrainedAt.toLocaleString() : 'Never',
          version: `v${m.version || 1}`,
        })),
      };
    }

    default:
      throw new ApiError(400, 'Invalid report type');
  }
};

// @desc   Generate & stream a PDF, CSV or Excel report
// @route  GET /api/admin/reports/export?type=donations&format=csv
const exportReport = asyncHandler(async (req, res) => {
  const { type, format } = req.query;
  if (!REPORT_TYPES.includes(type)) throw new ApiError(400, `Invalid report type. Valid types: ${REPORT_TYPES.join(', ')}`);
  if (!['csv', 'pdf', 'excel', 'xlsx'].includes(format)) throw new ApiError(400, 'Invalid format. Use csv, pdf, or excel');

  const { title, columns, rows } = await buildReportData(type);
  const filename = `${type}-report-${new Date().toISOString().slice(0, 10)}`;
  const normalizedFormat = format === 'xlsx' ? 'excel' : format;

  await recordAudit({
    actor: req.user,
    action: 'report_exported',
    entityType: 'report',
    entityLabel: title,
    message: `Exported "${title}" as ${normalizedFormat.toUpperCase()} (${rows.length} record${rows.length === 1 ? '' : 's'})`,
    req,
  });

  if (normalizedFormat === 'csv') {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
    return res.send(buildCsv(columns, rows));
  }

  if (normalizedFormat === 'excel') {
    // buildExcel expects columns with { key, label, width } — already that shape
    const excelColumns = columns.map((c) => ({ key: c.key, header: c.label, width: c.width }));
    const buffer = await buildExcel({ title, columns: excelColumns, rows, sheetName: title });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
    res.setHeader('Content-Length', buffer.length);
    return res.send(buffer);
  }

  // PDF
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}.pdf"`);
  return buildPdf({ title, columns, rows }).pipe(res);
});

module.exports = {
  getOverview,
  getUsers,
  getUserById,
  updateUser,
  suspendUser,
  activateUser,
  changeUserRole,
  updateUserStatus,
  deleteUser,
  getNgos,
  approveNgo,
  rejectNgo,
  suspendNgo,
  verifyNgo,
  getVolunteers,
  trackVolunteer,
  getDonationsMonitor,
  getDeliveriesMonitor,
  updateDonationStatus,
  updateDeliveryStatus,
  getLiveMap,
  getPresence,
  getAnalytics,
  getAuditLogs,
  getSystemHealth,
  getErrorLogs,
  getErrorLogsSummary,
  exportReport,
};
