import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { toggleTheme } from '../../store/slices/uiSlice';

const ThemeToggle = ({ className = '' }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const theme = useSelector((state) => state.ui.theme);
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={() => dispatch(toggleTheme())}
      aria-label={isDark ? t('common.switchToLight') : t('common.switchToDark')}
      aria-pressed={isDark}
      className={`relative inline-flex h-9 w-16 items-center rounded-full border border-secondary-200 dark:border-white/15 bg-white/70 dark:bg-white/5 px-1 backdrop-blur-md transition-colors duration-300 ${className}`}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-white shadow-md"
        style={{ marginLeft: isDark ? '1.75rem' : '0' }}
      >
        {isDark ? (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"
              fill="currentColor"
            />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="4.5" fill="currentColor" />
            <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <path d="M12 2.5v2.2M12 19.3v2.2M21.5 12h-2.2M4.7 12H2.5M18.5 5.5l-1.5 1.5M7 17l-1.5 1.5M18.5 18.5L17 17M7 7 5.5 5.5" />
            </g>
          </svg>
        )}
      </motion.span>
    </button>
  );
};

export default ThemeToggle;
