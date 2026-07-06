import { Flame, ArrowUp, Minus, ArrowDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';

// Mirrors the backend's `expiryRiskLabel` output — a real urgency score derived
// from how soon the donation expires, not a fabricated tag.
const PRIORITY = {
  critical: { key: 'critical', icon: Flame, className: 'bg-danger/10 text-danger border-danger/30' },
  high: { key: 'high', icon: ArrowUp, className: 'bg-warning/10 text-warning border-warning/30' },
  moderate: { key: 'moderate', icon: Minus, className: 'bg-primary/10 text-primary border-primary/30' },
  low: { key: 'low', icon: ArrowDown, className: 'bg-secondary-200/60 text-secondary-500 border-secondary-300 dark:bg-white/5 dark:text-slate-400 dark:border-white/10' },
};

const PriorityBadge = ({ priority, className = '' }) => {
  const { t } = useTranslation();
  const meta = PRIORITY[priority] || PRIORITY.low;
  const Icon = meta.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${meta.className} ${className}`}>
      <Icon size={12} aria-hidden="true" />
      {t('priority.suffixLabel', { level: t(`priority.${meta.key}`) })}
    </span>
  );
};

export default PriorityBadge;
