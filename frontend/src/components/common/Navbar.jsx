import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { Download, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';
import LanguageSwitcher from './LanguageSwitcher';
import UserMenu from './UserMenu';
import { closeMobileNav, toggleMobileNav } from '../../store/slices/uiSlice';
import { logout } from '../../store/slices/authSlice';
import { usePWAInstall } from '../../contexts/PWAInstallContext';

const Navbar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const isOpen = useSelector((state) => state.ui.isMobileNavOpen);
  const user = useSelector((state) => state.auth.user);
  const [scrolled, setScrolled] = useState(false);
  const { canInstall, isStandalone, install } = usePWAInstall();

  const NAV_LINKS = [
    { label: t('nav.home'), to: '/', hash: '' },
    { label: t('nav.about'), to: '/', hash: '#about' },
    { label: t('nav.features'), to: '/', hash: '#features' },
    { label: t('nav.impact'), to: '/', hash: '#impact' },
    { label: t('nav.contact'), to: '/', hash: '#contact' },
    { label: t('nav.liveImpact'), to: '/impact', route: true },
    { label: t('nav.leaderboard'), to: '/leaderboard', route: true },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navClasses = scrolled
    ? 'bg-white/80 dark:bg-secondary-900/80 shadow-glass dark:shadow-glass-dark border-white/40 dark:border-white/10'
    : 'bg-white/40 dark:bg-secondary-900/40 border-transparent';

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4">
      <nav
        className={`mx-auto flex max-w-7xl items-center justify-between rounded-2xl border ${navClasses} px-4 py-3 backdrop-blur-xl transition-all duration-300 sm:px-6`}
      >
        <Logo />

        <div className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) =>
            link.route ? (
              <Link
                key={link.label}
                to={link.to}
                className="rounded-lg px-4 py-2 text-sm font-medium text-secondary-600 transition-colors duration-200 hover:bg-primary/10 hover:text-primary dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-accent-300"
              >
                {link.label}
              </Link>
            ) : (
              <a
                key={link.label}
                href={`${link.to}${link.hash}`}
                className="rounded-lg px-4 py-2 text-sm font-medium text-secondary-600 transition-colors duration-200 hover:bg-primary/10 hover:text-primary dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-accent-300"
              >
                {link.label}
              </a>
            )
          )}
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <button
            type="button"
            onClick={() => navigate('/search')}
            aria-label={t('common.search')}
            className="grid h-9 w-9 place-items-center rounded-xl border border-secondary-200 text-secondary-500 transition-colors hover:border-primary hover:text-primary dark:border-white/10 dark:text-slate-400 dark:hover:text-accent-300"
          >
            <Search size={16} aria-hidden="true" />
          </button>
          <LanguageSwitcher />
          <ThemeToggle />
          {/* Hide entirely when already running as installed PWA */}
          {!isStandalone && (
            canInstall ? (
              <button
                onClick={install}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/60 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary backdrop-blur transition-colors hover:bg-primary hover:text-white dark:border-violet-400/40 dark:bg-violet-500/10 dark:text-violet-300 dark:hover:bg-violet-500 dark:hover:text-white"
                title={t('nav.installAppTitle')}
              >
                <Download size={15} aria-hidden="true" /> {t('nav.installApp')}
              </button>
            ) : (
              <Link
                to="/download-app"
                className="inline-flex items-center gap-1.5 rounded-lg border border-secondary-200 bg-white/60 px-4 py-2 text-sm font-medium text-secondary-700 backdrop-blur transition-colors hover:border-primary hover:text-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:text-accent-300"
              >
                <Download size={15} aria-hidden="true" /> {t('nav.getApp')}
              </Link>
            )
          )}
          {user ? (
            <UserMenu user={user} />
          ) : (
            <>
              <NavLink to="/login" className="btn-secondary !px-5 !py-2.5 text-sm">
                {t('nav.login')}
              </NavLink>
              <NavLink to="/register" className="btn-primary !px-5 !py-2.5 text-sm">
                {t('nav.register')}
              </NavLink>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <LanguageSwitcher />
          <ThemeToggle />
          <button
            type="button"
            onClick={() => dispatch(toggleMobileNav())}
            aria-label={t('nav.toggleMenu')}
            aria-expanded={isOpen}
            className="grid h-10 w-10 place-items-center rounded-xl border border-secondary-200 dark:border-white/15 bg-white/70 dark:bg-white/5 text-secondary-700 dark:text-white"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {isOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="glass-card mx-auto mt-3 max-w-7xl space-y-1 p-4 lg:hidden"
          >
            {NAV_LINKS.map((link) =>
              link.route ? (
                <Link
                  key={link.label}
                  to={link.to}
                  onClick={() => dispatch(closeMobileNav())}
                  className="block rounded-lg px-4 py-2.5 text-sm font-medium text-secondary-700 hover:bg-primary/10 hover:text-primary dark:text-slate-200 dark:hover:bg-white/10"
                >
                  {link.label}
                </Link>
              ) : (
                <a
                  key={link.label}
                  href={`${link.to}${link.hash}`}
                  onClick={() => dispatch(closeMobileNav())}
                  className="block rounded-lg px-4 py-2.5 text-sm font-medium text-secondary-700 hover:bg-primary/10 hover:text-primary dark:text-slate-200 dark:hover:bg-white/10"
                >
                  {link.label}
                </a>
              )
            )}
            <div className="mt-2 flex flex-wrap gap-3 border-t border-secondary-200/70 dark:border-white/10 pt-3">
              {user ? (
                <>
                  <Link
                    to={`/${user.role}/dashboard`}
                    onClick={() => dispatch(closeMobileNav())}
                    className="btn-primary flex-1 text-sm"
                  >
                    {t('nav.dashboard')}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      dispatch(closeMobileNav());
                      // Not awaited: auth state clears synchronously inside
                      // the thunk, and navigation must not wait on the
                      // server logout call / push unsubscribe.
                      dispatch(logout());
                      navigate('/', { replace: true });
                    }}
                    className="btn-secondary flex-1 text-sm"
                  >
                    {t('nav.logout')}
                  </button>
                </>
              ) : (
                <>
                  <NavLink
                    to="/login"
                    onClick={() => dispatch(closeMobileNav())}
                    className="btn-secondary flex-1 text-sm"
                  >
                    {t('nav.login')}
                  </NavLink>
                  <NavLink
                    to="/register"
                    onClick={() => dispatch(closeMobileNav())}
                    className="btn-primary flex-1 text-sm"
                  >
                    {t('nav.register')}
                  </NavLink>
                </>
              )}
              {!isStandalone && (
                canInstall ? (
                  <button
                    onClick={() => { install(); dispatch(closeMobileNav()); }}
                    className="btn-primary flex-1 text-sm inline-flex items-center justify-center gap-1.5"
                  >
                    <Download size={15} aria-hidden="true" /> {t('nav.installApp')}
                  </button>
                ) : (
                  <Link
                    to="/download-app"
                    onClick={() => dispatch(closeMobileNav())}
                    className="btn-secondary flex-1 text-sm inline-flex items-center justify-center gap-1.5"
                  >
                    <Download size={15} aria-hidden="true" /> {t('nav.getApp')}
                  </Link>
                )
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
