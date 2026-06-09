import { motion } from 'framer-motion';

const VARIANTS = {
  success: 'bg-success/10 border-success/30 text-success',
  error: 'bg-danger/10 border-danger/30 text-danger',
  warning: 'bg-warning/10 border-warning/30 text-warning',
  info: 'bg-primary/10 border-primary/30 text-primary',
};

const ICONS = {
  success: 'M5 13 9 17 19 7',
  error: 'M6 6l12 12M18 6 6 18',
  warning: 'M12 9v4m0 4h.01M10.3 3.86 1.82 18a1 1 0 0 0 .87 1.5h18.62a1 1 0 0 0 .87-1.5L13.7 3.86a1 1 0 0 0-1.74 0Z',
  info: 'M12 8h.01M11 12h1v4h1',
};

const Alert = ({ variant = 'info', children }) => {
  if (!children) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -8, height: 0 }}
      animate={{ opacity: 1, y: 0, height: 'auto' }}
      exit={{ opacity: 0, y: -8, height: 0 }}
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${VARIANTS[variant]}`}
      role="alert"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0">
        <path d={ICONS[variant]} />
      </svg>
      <span>{children}</span>
    </motion.div>
  );
};

export default Alert;
