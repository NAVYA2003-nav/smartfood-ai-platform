import { createContext, useCallback, useContext, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

/* ─── Context ─────────────────────────────────────────────────── */
const ToastCtx = createContext(null);

const ICONS = {
  success: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M8 12l3 3 5-5" />
    </svg>
  ),
  error: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M15 9l-6 6M9 9l6 6" />
    </svg>
  ),
  warning: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.3 3.86L1.82 18a1 1 0 0 0 .87 1.5h18.62a1 1 0 0 0 .87-1.5L13.7 3.86a1 1 0 0 0-1.74 0Z" />
      <path d="M12 9v4M12 17h.01" />
    </svg>
  ),
  info: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8h.01M11 12h1v4h1" />
    </svg>
  ),
};

const STYLES = {
  success: 'bg-success/10 border-success/30 text-success-700 dark:text-success-400',
  error:   'bg-primary/10 border-primary/30 text-primary-700 dark:text-primary-400',
  warning: 'bg-warning/10 border-warning/30 text-yellow-700 dark:text-yellow-400',
  info:    'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/30 dark:border-blue-800 dark:text-blue-400',
};

const ICON_STYLES = {
  success: 'text-success',
  error:   'text-primary',
  warning: 'text-warning',
  info:    'text-blue-500',
};

/* ─── Single Toast item ────────────────────────────────────────── */
function ToastItem({ id, type, message, onDismiss }) {
  const { t } = useTranslation();
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(id), 4200);
    return () => clearTimeout(timer);
  }, [id, onDismiss]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12, scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm font-medium shadow-glass backdrop-blur-xl max-w-sm w-full ${STYLES[type]}`}
      role="alert"
    >
      <span className={`mt-0.5 shrink-0 ${ICON_STYLES[type]}`}>{ICONS[type]}</span>
      <span className="flex-1 leading-snug">{message}</span>
      <button
        onClick={() => onDismiss(id)}
        className="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
        aria-label={t('common.dismiss')}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </motion.div>
  );
}

/* ─── Provider ─────────────────────────────────────────────────── */
let _id = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((type, message) => {
    const id = ++_id;
    setToasts((prev) => [...prev, { id, type, message }]);
    return id;
  }, []);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = {
    success: (msg) => push('success', msg),
    error:   (msg) => push('error', msg),
    warning: (msg) => push('warning', msg),
    info:    (msg) => push('info', msg),
  };

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      {createPortal(
        <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2 items-end pointer-events-none">
          <AnimatePresence mode="sync">
            {toasts.map((t) => (
              <div key={t.id} className="pointer-events-auto">
                <ToastItem {...t} onDismiss={dismiss} />
              </div>
            ))}
          </AnimatePresence>
        </div>,
        document.body,
      )}
    </ToastCtx.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
};
