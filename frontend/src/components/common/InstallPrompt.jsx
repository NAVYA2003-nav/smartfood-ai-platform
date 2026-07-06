import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../../contexts/PWAInstallContext';

const DISMISS_KEY = 'sfai_install_dismissed';
const DISMISS_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days — re-prompt after a week

function isDismissed() {
  const ts = localStorage.getItem(DISMISS_KEY);
  if (!ts) return false;
  return Date.now() - Number(ts) < DISMISS_TTL;
}

export default function InstallPrompt() {
  const { canInstall, isStandalone, install } = usePWAInstall();
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (canInstall && !isStandalone && !isDismissed()) {
      setVisible(true);
    }
  }, [canInstall, isStandalone]);

  if (!visible || !canInstall || isStandalone) return null;

  const handleInstall = async () => {
    await install();
    setVisible(false);
  };

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setVisible(false);
  };

  return createPortal(
    <div className="fixed bottom-6 left-6 z-[9998] max-w-xs">
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          className="flex items-start gap-3 rounded-2xl border border-secondary-200/60 bg-white/95 px-4 py-3.5 text-sm font-medium text-secondary-800 shadow-glass backdrop-blur-xl dark:border-white/10 dark:bg-secondary-900/95 dark:text-slate-100"
          role="dialog"
          aria-label={t('download.installTitle')}
        >
          <Download size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          <div className="flex-1">
            <p className="leading-snug">{t('download.installBanner')}</p>
            <button onClick={handleInstall} className="btn-primary mt-2.5 !px-3 !py-1.5 text-xs">
              {t('download.installNow')}
            </button>
          </div>
          <button
            onClick={handleDismiss}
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
