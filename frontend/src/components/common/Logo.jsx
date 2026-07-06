import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const Logo = ({ className = '' }) => {
  const { t } = useTranslation();
  return (
  <Link to="/" className={`group inline-flex items-center gap-2.5 ${className}`}>
    <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-glow transition-transform duration-200 group-hover:scale-105">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path
          d="M12 2C8 2 5 5.5 5 9.5C5 13 7 15.5 9.5 17L9 22H15L14.5 17C17 15.5 19 13 19 9.5C19 5.5 16 2 12 2Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
          fill="rgba(255,255,255,0.18)"
        />
        <path d="M9 9.5C9 7.5 10.3 6 12 6C13.7 6 15 7.5 15 9.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </span>
    <span className="flex flex-col leading-none">
      <span className="text-lg font-extrabold tracking-tight text-secondary-900 dark:text-white">
        SmartFood<span className="text-primary">AI</span>
      </span>
      <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-secondary-400 dark:text-slate-500">
        {t('common.logoTagline')}
      </span>
    </span>
  </Link>
  );
};

export default Logo;
