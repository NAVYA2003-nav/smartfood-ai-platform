const STATUS_STYLES = {
  pending: 'bg-warning/10 text-warning border-warning/30',
  ngo_assigned: 'bg-primary/10 text-primary border-primary/30',
  volunteer_assigned: 'bg-primary/10 text-primary border-primary/30',
  picked_up: 'bg-accent/10 text-accent-600 dark:text-accent-300 border-accent/30',
  in_transit: 'bg-accent/10 text-accent-600 dark:text-accent-300 border-accent/30',
  delivered: 'bg-success/10 text-success border-success/30',
  cancelled: 'bg-secondary-200/60 text-secondary-500 border-secondary-300 dark:bg-white/5 dark:text-slate-400 dark:border-white/10',
  expired: 'bg-danger/10 text-danger border-danger/30',
};

const STATUS_LABELS = {
  pending: 'Pending',
  ngo_assigned: 'NGO Assigned',
  volunteer_assigned: 'Volunteer Assigned',
  picked_up: 'Picked Up',
  in_transit: 'In Transit',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  expired: 'Expired',
};

const StatusBadge = ({ status, className = '' }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_STYLES[status] || STATUS_STYLES.pending} ${className}`}
  >
    <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
    {STATUS_LABELS[status] || status}
  </span>
);

export default StatusBadge;
