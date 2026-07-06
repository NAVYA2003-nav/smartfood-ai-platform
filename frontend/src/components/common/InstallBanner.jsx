/**
 * Floating "Install App" pill — appears at the bottom-right of the screen
 * whenever the browser fires `beforeinstallprompt` (Chrome/Edge on Windows,
 * Android Chrome). Dismissed when the user installs or clicks ✕.
 *
 * Shown inside authenticated pages where the Navbar may not be visible.
 */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../../contexts/PWAInstallContext';

export default function InstallBanner() {
  const { canInstall, install } = usePWAInstall();
  const { t } = useTranslation();
  const [dismissed, setDismissed] = useState(false);

  const handleInstall = async () => {
    const accepted = await install();
    if (accepted) setDismissed(true);
  };

  return (
    <AnimatePresence>
      {canInstall && !dismissed && (
        <motion.div
          initial={{ opacity: 0, y: 80, scale: 0.9 }}
          animate={{ opacity: 1, y: 0,  scale: 1 }}
          exit={  { opacity: 0, y: 80,  scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
          className="fixed bottom-6 right-6 z-[9999] flex items-center gap-3 rounded-2xl border border-primary/30 bg-white/90 px-4 py-3 shadow-2xl backdrop-blur-xl dark:border-violet-500/30 dark:bg-secondary-900/90"
          role="complementary"
          aria-label={t('download.installBannerAriaLabel')}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <Download size={18} className="text-primary" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-secondary-900 dark:text-white">
              {t('download.installTitle')}
            </p>
            <p className="text-xs text-secondary-500 dark:text-slate-400">
              {t('download.installSubtitle')}
            </p>
          </div>
          <button
            onClick={handleInstall}
            className="ml-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-primary/90 active:scale-95"
          >
            {t('download.installNow')}
          </button>
          <button
            onClick={() => setDismissed(true)}
            className="ml-0.5 rounded-lg p-1 text-secondary-400 transition-colors hover:bg-secondary-100 hover:text-secondary-600 dark:hover:bg-white/10 dark:hover:text-slate-200"
            aria-label={t('common.dismiss')}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
