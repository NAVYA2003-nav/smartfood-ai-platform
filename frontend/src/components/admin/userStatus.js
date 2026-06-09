// Derives a single display status for a managed account from the User model's
// independent isActive / isSuspended / approvalStatus fields — keeps every
// admin list & badge reading the same precedence rules.
export const deriveUserStatus = (user) => {
  if (!user) return 'active';
  if (user.isSuspended) return 'suspended';
  if (!user.isActive) return 'inactive';
  if ((user.role === 'ngo' || user.role === 'volunteer') && user.approvalStatus === 'pending') return 'pending';
  if (user.approvalStatus === 'rejected') return 'rejected';
  return 'active';
};

export const STATUS_STYLES = {
  active: 'bg-success/10 text-success border-success/30',
  pending: 'bg-warning/10 text-warning border-warning/30',
  rejected: 'bg-danger/10 text-danger border-danger/30',
  suspended: 'bg-danger/10 text-danger border-danger/30',
  inactive: 'bg-secondary-200/60 text-secondary-500 border-secondary-300 dark:bg-white/5 dark:text-slate-400 dark:border-white/10',
};

export const STATUS_LABELS = {
  active: 'Active',
  pending: 'Pending Approval',
  rejected: 'Rejected',
  suspended: 'Suspended',
  inactive: 'Inactive',
};

export const ROLE_LABELS = {
  donor: 'Donor',
  ngo: 'NGO',
  volunteer: 'Volunteer',
  admin: 'Admin',
};
