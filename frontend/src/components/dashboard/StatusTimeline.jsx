import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const FLOW = ['pending', 'ngo_assigned', 'volunteer_assigned', 'picked_up', 'in_transit', 'delivered'];

const FLOW_LABEL_KEYS = {
  pending: 'donation.status.submitted',
  ngo_assigned: 'donation.status.ngo_assigned',
  volunteer_assigned: 'donation.status.volunteer_assigned',
  picked_up: 'donation.status.picked_up',
  in_transit: 'donation.status.in_transit',
  delivered: 'donation.status.delivered',
};

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : null;

/**
 * Visual stepper rendering `statusHistory` against the canonical STATUS_FLOW.
 * Handles the `cancelled`/`expired` terminal states as a distinct halted state.
 */
const StatusTimeline = ({ status, statusHistory = [] }) => {
  const { t } = useTranslation();
  const isHalted = status === 'cancelled' || status === 'expired';
  const currentIndex = isHalted ? -1 : FLOW.indexOf(status);
  const historyByStatus = Object.fromEntries(statusHistory.map((h) => [h.status, h.changedAt]));

  return (
    <ol className="space-y-0">
      {FLOW.map((step, index) => {
        const isComplete = !isHalted && index <= currentIndex;
        const isCurrent = !isHalted && index === currentIndex;
        const isLast = index === FLOW.length - 1;

        return (
          <li key={step} className="relative flex gap-4 pb-8 last:pb-0">
            {!isLast && (
              <span
                className={`absolute left-[15px] top-8 h-[calc(100%-1.5rem)] w-0.5 ${
                  isComplete && index < currentIndex ? 'bg-primary' : 'bg-secondary-200 dark:bg-white/10'
                }`}
                aria-hidden="true"
              />
            )}
            <motion.span
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, delay: index * 0.05 }}
              className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-xs font-bold ${
                isComplete
                  ? 'border-primary bg-primary text-white'
                  : 'border-secondary-300 bg-white text-secondary-400 dark:border-white/15 dark:bg-surface-dark dark:text-slate-500'
              } ${isCurrent ? 'ring-4 ring-primary/20' : ''}`}
            >
              {isComplete ? <Check size={15} aria-hidden="true" /> : index + 1}
            </motion.span>
            <div className="pt-1">
              <p className={`text-sm font-semibold ${isComplete ? 'text-secondary-900 dark:text-white' : 'text-secondary-400 dark:text-slate-500'}`}>
                {t(FLOW_LABEL_KEYS[step])}
              </p>
              {historyByStatus[step] && (
                <p className="text-xs text-secondary-400 dark:text-slate-500">{formatDate(historyByStatus[step])}</p>
              )}
            </div>
          </li>
        );
      })}

      {isHalted && (
        <li className="flex gap-4">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-danger bg-danger/10 text-danger">
            <X size={15} aria-hidden="true" />
          </span>
          <div className="pt-1">
            <p className="text-sm font-semibold text-danger">{status === 'cancelled' ? t('donation.status.cancelled') : t('donation.status.expired')}</p>
            {historyByStatus[status] && (
              <p className="text-xs text-secondary-400 dark:text-slate-500">{formatDate(historyByStatus[status])}</p>
            )}
          </div>
        </li>
      )}
    </ol>
  );
};

export default StatusTimeline;
