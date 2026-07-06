import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/**
 * Lightweight centred modal — backdrop click / Escape-free, close button only,
 * to keep keyboard handling simple and predictable across the new NGO panels
 * (route preview, donor contact card, food detail) that all need the same shell.
 */
const Modal = ({ open, onClose, title, children, maxWidthClassName = 'max-w-lg' }) => {
  const { t } = useTranslation();
  return (
  <AnimatePresence>
    {open && (
      <>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] bg-secondary-900/50 backdrop-blur-sm"
          onClick={onClose}
        />
        <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto p-4">
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
            className={`glass-card relative w-full ${maxWidthClassName} space-y-4 p-6`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-lg font-bold text-secondary-900 dark:text-white">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('common.close')}
                className="rounded-lg p-1.5 text-secondary-400 hover:bg-secondary-100 hover:text-secondary-700 dark:text-slate-500 dark:hover:bg-white/10 dark:hover:text-slate-200"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      </>
    )}
  </AnimatePresence>
  );
};

export default Modal;
