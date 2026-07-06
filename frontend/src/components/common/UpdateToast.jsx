import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { RefreshCw, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { onUpdateAvailable, applyUpdate } from '../../services/swUpdate';

// Persistent prompt shown when a new app version has installed and is
// waiting to take over. Unlike regular toasts, this does not auto-dismiss.
export default function UpdateToast() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => onUpdateAvailable(() => setVisible(true)), []);

  if (!visible) return null;

  const handleRefresh = () => {
    setRefreshing(true);
    applyUpdate();
  };

  return createPortal(
    <div className="fixed bottom-6 left-1/2 z-[9999] -translate-x-1/2 px-4">
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          className="flex items-center gap-3 rounded-2xl border border-primary/30 bg-white/95 px-4 py-3.5 text-sm font-medium text-secondary-800 shadow-glass backdrop-blur-xl dark:border-primary/40 dark:bg-secondary-900/95 dark:text-slate-100"
          role="alert"
        >
          <RefreshCw size={16} className="shrink-0 text-primary" aria-hidden="true" />
          <span className="flex-1 leading-snug">{t('update.newVersion')}</span>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn-primary shrink-0 !px-3 !py-1.5 text-xs disabled:opacity-60"
          >
            {refreshing ? t('update.updating') : t('common.refresh')}
          </button>
          <button
            onClick={() => setVisible(false)}
            className="shrink-0 opacity-60 transition-opacity hover:opacity-100"
            aria-label={t('common.dismiss')}
          >
            <X size={14} />
          </button>
        </motion.div>
      </AnimatePresence>
    </div>,
    document.body,
  );
}
