// Unified account-status state machine for the Admin Users/NGOs/Volunteers
// tables' status dropdown. Mirrors frontend/src/components/admin/userStatus.js —
// duplicated deliberately (same pattern as the Delivery<->Donation status
// vocab mapping elsewhere) since the two runtimes can't share a module.
//
// The underlying fields (isActive/isSuspended/isBlocked/approvalStatus/
// ngoProfile.isVerified/volunteerProfile.availabilityStatus) remain the real
// source of truth for the rest of the app (auth gating, NGO approval flow,
// volunteer matching) — this is purely the derived single-value view and the
// admin override's validated target.

const deriveAccountStatus = (user) => {
  if (!user) return 'active';
  if (user.isBlocked) return 'blocked';
  if (user.isSuspended) return 'suspended';
  if (!user.isActive) return 'inactive';
  if ((user.role === 'ngo' || user.role === 'volunteer') && user.approvalStatus === 'pending') return 'pending';
  if (user.approvalStatus === 'rejected') return 'rejected';
  if (user.role === 'ngo') return user.ngoProfile?.isVerified ? 'verified' : 'active';
  if (user.role === 'volunteer') return user.volunteerProfile?.availabilityStatus || 'available';
  return 'active';
};

const ROLE_STATUS_OPTIONS = {
  donor: ['active', 'inactive', 'suspended', 'blocked'],
  ngo: ['pending', 'verified', 'active', 'inactive', 'suspended', 'blocked'],
  volunteer: ['available', 'busy', 'offline', 'active', 'inactive', 'suspended', 'blocked'],
};

// Valid next-states from each current state. Operational sub-states
// (available/busy/offline/verified) are only reachable from 'active' (or each
// other) — a blocked/suspended account must first return to 'active' or
// 'inactive', it cannot jump straight back into an operational state.
const ALLOWED_TRANSITIONS = {
  active: ['inactive', 'suspended', 'blocked', 'available', 'busy', 'offline', 'verified'],
  available: ['busy', 'offline', 'inactive', 'suspended', 'blocked'],
  busy: ['available', 'offline', 'inactive', 'suspended', 'blocked'],
  offline: ['available', 'busy', 'inactive', 'suspended', 'blocked'],
  verified: ['inactive', 'suspended', 'blocked'],
  pending: ['active', 'inactive', 'suspended', 'blocked'],
  rejected: ['active', 'inactive'],
  inactive: ['active', 'suspended', 'blocked'],
  suspended: ['active', 'inactive'],
  blocked: ['active', 'inactive'],
};

module.exports = { deriveAccountStatus, ROLE_STATUS_OPTIONS, ALLOWED_TRANSITIONS };
