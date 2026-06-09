import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

const RISK_STYLES = {
  critical: 'bg-danger/10 text-danger border-danger/30',
  high: 'bg-warning/10 text-warning border-warning/30',
  moderate: 'bg-accent/10 text-accent-600 dark:text-accent-300 border-accent/30',
  low: 'bg-success/10 text-success border-success/30',
};

const formatRemaining = (ms) => {
  if (ms <= 0) return 'Expired';
  const totalMinutes = Math.floor(ms / 60000);
  if (totalMinutes < 60) return `${Math.max(1, totalMinutes)}m left`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours < 48) return `${hours}h ${minutes}m left`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h left`;
};

/**
 * Live-ticking "time left until expiry" badge — recomputed from the donation's
 * real `expiryTime` every 30s (rather than a server-snapshotted string), so an
 * NGO scanning the available-food list always sees an accurate countdown.
 * Colour follows the AI engine's own `expiryRisk` label when provided, so the
 * urgency colour always matches the score the NGO is being shown elsewhere.
 */
const ExpiryCountdown = ({ expiryTime, risk, className = '' }) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30 * 1000);
    return () => clearInterval(id);
  }, []);

  const msLeft = new Date(expiryTime).getTime() - now;
  const style = RISK_STYLES[risk] || (msLeft <= 0 ? RISK_STYLES.critical : RISK_STYLES.moderate);

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${style} ${className}`}>
      <Clock size={13} aria-hidden="true" />
      {formatRemaining(msLeft)}
    </span>
  );
};

export default ExpiryCountdown;
