// Unified account-status state machine for the Admin Users/NGOs/Volunteers
// tables' status dropdown. Mirrors backend/utils/accountStatus.js — duplicated
// deliberately (same pattern as other frontend/backend status-vocab mirrors in
// this codebase) since the two runtimes can't share a module.
//
// The underlying fields (isActive/isSuspended/isBlocked/approvalStatus/
// ngoProfile.isVerified/volunteerProfile.availabilityStatus) remain the real
// source of truth for the rest of the app — this is purely the derived
// single-value view every admin list & badge reads.
export const deriveAccountStatus = (user) => {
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

// Backward-compat alias — existing callers import this name.
export const deriveUserStatus = deriveAccountStatus;

export const STATUS_STYLES = {
  active: 'bg-success/10 text-success border-success/30',
  available: 'bg-success/10 text-success border-success/30',
  verified: 'bg-success/10 text-success border-success/30',
  busy: 'bg-warning/10 text-warning border-warning/30',
  pending: 'bg-warning/10 text-warning border-warning/30',
  offline: 'bg-secondary-200/60 text-secondary-500 border-secondary-300 dark:bg-white/5 dark:text-slate-400 dark:border-white/10',
  inactive: 'bg-secondary-200/60 text-secondary-500 border-secondary-300 dark:bg-white/5 dark:text-slate-400 dark:border-white/10',
  rejected: 'bg-danger/10 text-danger border-danger/30',
  suspended: 'bg-danger/10 text-danger border-danger/30',
  blocked: 'bg-danger/10 text-danger border-danger/30',
};

export const STATUS_LABELS = {
  active: 'Active',
  pending: 'Pending Approval',
  rejected: 'Rejected',
  suspended: 'Suspended',
  inactive: 'Inactive',
  blocked: 'Blocked',
  verified: 'Verified',
  available: 'Available',
  busy: 'Busy',
  offline: 'Offline',
};

export const ROLE_LABELS = {
  donor: 'Donor',
  ngo: 'NGO',
  volunteer: 'Volunteer',
  admin: 'Admin',
};

// Role-scoped option lists, in the order given by the product spec.
export const ROLE_STATUS_OPTIONS = {
  donor: ['active', 'inactive', 'suspended', 'blocked'],
  ngo: ['pending', 'verified', 'active', 'inactive', 'suspended', 'blocked'],
  volunteer: ['available', 'busy', 'offline', 'active', 'inactive', 'suspended', 'blocked'],
};

// Valid next-states from each current state — mirrors backend/utils/accountStatus.js.
// Operational sub-states (available/busy/offline/verified) are only reachable
// from 'active' (or each other); 'blocked'/'suspended' must first return to
// 'active' or 'inactive' before an operational state can be selected again.
export const ALLOWED_TRANSITIONS = {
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

// The options a dropdown should offer for a given user right now: valid next
// states for their current status, intersected with what their role supports.
export const nextStatusOptions = (user) => {
  const current = deriveAccountStatus(user);
  const roleOptions = ROLE_STATUS_OPTIONS[user?.role] || [];
  return (ALLOWED_TRANSITIONS[current] || []).filter((s) => roleOptions.includes(s));
};
