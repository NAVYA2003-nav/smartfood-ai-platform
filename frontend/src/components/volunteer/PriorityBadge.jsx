import { Flame, ArrowUp, Minus, ArrowDown } from 'lucide-react';

// Mirrors the backend's `expiryRiskLabel` output — a real urgency score derived
// from how soon the donation expires, not a fabricated tag.
const PRIORITY = {
  critical: { label: 'Critical', icon: Flame, className: 'bg-danger/10 text-danger border-danger/30' },
  high: { label: 'High', icon: ArrowUp, className: 'bg-warning/10 text-warning border-warning/30' },
  moderate: { label: 'Moderate', icon: Minus, className: 'bg-primary/10 text-primary border-primary/30' },
  low: { label: 'Low', icon: ArrowDown, className: 'bg-secondary-200/60 text-secondary-500 border-secondary-300 dark:bg-white/5 dark:text-slate-400 dark:border-white/10' },
};

const PriorityBadge = ({ priority, className = '' }) => {
  const meta = PRIORITY[priority] || PRIORITY.low;
  const Icon = meta.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${meta.className} ${className}`}>
      <Icon size={12} aria-hidden="true" />
      {meta.label} priority
    </span>
  );
};

export default PriorityBadge;
