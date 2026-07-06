import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { clearRewardEarned } from '../../store/slices/notificationSlice';
import { Trophy } from 'lucide-react';

const AUTO_DISMISS_MS = 4000;

export default function RewardToast() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { points, message, timestamp } = useSelector((s) => s.notifications.rewardEarned);
  const visible = !!timestamp && points > 0;

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => dispatch(clearRewardEarned()), AUTO_DISMISS_MS);
    return () => clearTimeout(t);
  }, [visible, timestamp, dispatch]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={timestamp}
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          className="fixed bottom-24 right-5 z-[9999] flex items-center gap-3 rounded-2xl
                     bg-gradient-to-r from-amber-500 to-yellow-400 px-5 py-3.5
                     shadow-xl shadow-amber-400/40"
          role="status"
          aria-live="polite"
        >
          <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-white/25">
            <Trophy size={20} className="text-white" aria-hidden="true" />
          </span>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-extrabold text-white">{t('rewards.pointsEarned', { points })}</span>
            <span className="max-w-[200px] truncate text-xs font-medium text-white/90">{message}</span>
          </div>
          <button
            onClick={() => dispatch(clearRewardEarned())}
            aria-label={t('rewards.dismissNotification')}
            className="ml-1 rounded-full p-1 text-white/70 transition-colors hover:text-white"
          >
            ×
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
