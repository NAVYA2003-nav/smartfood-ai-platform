import { useEffect, useState } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const RISK_STYLES = {
  critical: 'bg-danger/10 text-danger border-danger/30',
  high: 'bg-warning/10 text-warning border-warning/30',
  moderate: 'bg-accent/10 text-accent-600 dark:text-accent-300 border-accent/30',
  low: 'bg-success/10 text-success border-success/30',
};

/* Tier derived from hours remaining (overrides the AI `risk` prop for the tier badge,
   which may lag if the AI scored it earlier than real-time). */
function getTier(hoursRemaining, t) {
  if (hoursRemaining <= 0) return { emoji: '🔴', label: t('expiry.tierCritical'), priority: 'critical', color: 'text-danger', bg: 'bg-danger/10 border-danger/30' };
  if (hoursRemaining <= 6)  return { emoji: '🔴', label: t('expiry.tierCritical'), priority: 'critical', color: 'text-danger', bg: 'bg-danger/10 border-danger/30' };
  if (hoursRemaining <= 24) return { emoji: '🟠', label: t('expiry.tierHigh'), priority: 'urgent', color: 'text-warning', bg: 'bg-warning/10 border-warning/30' };
  if (hoursRemaining <= 48) return { emoji: '🟡', label: t('expiry.tierMedium'), priority: 'high', color: 'text-amber-500 dark:text-amber-400', bg: 'bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-700/40' };
  return { emoji: '🟢', label: t('expiry.tierSafe'), priority: 'normal', color: 'text-success', bg: 'bg-success/10 border-success/30' };
}

const formatRemaining = (ms, t) => {
  if (ms <= 0) return t('expiry.expired');
  const totalMinutes = Math.floor(ms / 60000);
  if (totalMinutes < 60) return t('expiry.minutesLeft', { count: Math.max(1, totalMinutes) });
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours < 48) return t('expiry.hoursMinutesLeft', { hours, minutes });
  return t('expiry.daysHoursLeft', { days: Math.floor(hours / 24), hours: hours % 24 });
};

/**
 * Live-ticking "time left until expiry" badge — recomputed from the donation's
 * real `expiryTime` every 30s (rather than a server-snapshotted string), so an
 * NGO scanning the available-food list always sees an accurate countdown.
 * Colour follows the AI engine's own `expiryRisk` label when provided, so the
 * urgency colour always matches the score the NGO is being shown elsewhere.
 *
 * Now also shows a risk tier badge (🟢🟡🟠🔴) with pickup priority label.
 */
const ExpiryCountdown = ({ expiryTime, risk, showTier = true, className = '' }) => {
  const { t } = useTranslation();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30 * 1000);
    return () => clearInterval(id);
  }, []);

  const msLeft = new Date(expiryTime).getTime() - now;
  const hoursRemaining = msLeft / (1000 * 60 * 60);
  const tier = getTier(hoursRemaining, t);
  const countdownStyle = RISK_STYLES[risk] || (msLeft <= 0 ? RISK_STYLES.critical : RISK_STYLES.moderate);

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {/* Risk tier badge */}
      {showTier && (
        <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${tier.bg} ${tier.color}`}>
          <span aria-hidden="true">{tier.emoji}</span>
          {tier.label}
        </span>
      )}

      {/* Countdown */}
      <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${countdownStyle}`}>
        <Clock size={13} aria-hidden="true" />
        {formatRemaining(msLeft, t)}
      </span>

      {/* Priority indicator — only shown for high/critical */}
      {(tier.priority === 'urgent' || tier.priority === 'critical') && showTier && (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-danger">
          <AlertTriangle size={11} aria-hidden="true" />
          {t('expiry.pickupUrgency', { level: tier.priority === 'urgent' ? t('expiry.urgent') : t('priority.critical') })}
        </span>
      )}

      {/* Normal/High priority shown as subtle label */}
      {(tier.priority === 'normal' || tier.priority === 'high') && showTier && (
        <span className="text-xs text-secondary-400 dark:text-slate-500">
          {t('expiry.priorityLevel', { level: tier.priority === 'normal' ? t('expiry.normal') : t('priority.high') })}
        </span>
      )}
    </div>
  );
};

export default ExpiryCountdown;
