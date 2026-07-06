import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  Truck,
  Navigation as NavigationIcon,
  History,
  BarChart3,
  Bell,
  UserCircle,
  Menu,
  X,
  LogOut,
  Trophy,
  ScanLine,
  Award,
} from 'lucide-react';
import Logo from '../common/Logo';
import ThemeToggle from '../common/ThemeToggle';
import LanguageSwitcher from '../common/LanguageSwitcher';
import PageTransition from '../common/PageTransition';
import { logout } from '../../store/slices/authSlice';
import { fetchNotifications } from '../../store/slices/notificationSlice';
import useVolunteerLocation from '../../hooks/useVolunteerLocation';

const NAV_ITEMS = [
  { to: '/volunteer/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/volunteer/deliveries', labelKey: 'volunteer.deliveries', icon: Truck },
  { to: '/volunteer/navigation', labelKey: 'volunteer.navigation', icon: NavigationIcon },
  { to: '/volunteer/history', labelKey: 'volunteer.history', icon: History },
  { to: '/volunteer/analytics', labelKey: 'volunteer.analytics', icon: BarChart3 },
  { to: '/volunteer/rewards', labelKey: 'volunteer.rewards', icon: Trophy },
  { to: '/volunteer/scan', labelKey: 'volunteer.scanQr', icon: ScanLine },
  { to: '/volunteer/notifications', labelKey: 'volunteer.notifications', icon: Bell, badgeKey: 'unreadCount' },
  { to: '/volunteer/certificates', labelKey: 'nav.certificates', icon: Award },
  { to: '/volunteer/profile', labelKey: 'volunteer.profile', icon: UserCircle },
];

const navLinkClasses = ({ isActive }) =>
  `group relative flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
    isActive
      ? 'bg-primary text-white shadow-glow'
      : 'text-secondary-600 hover:bg-primary/10 hover:text-primary dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-accent-300'
  }`;

const SidebarContent = ({ unreadCount, onNavigate }) => {
  const { t } = useTranslation();
  return (
    <nav className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
      {NAV_ITEMS.map(({ to, labelKey, icon: Icon, end, badgeKey }) => (
        <NavLink key={to} to={to} end={end} className={navLinkClasses} onClick={onNavigate}>
          <Icon size={19} aria-hidden="true" />
          <span>{t(labelKey)}</span>
          {badgeKey === 'unreadCount' && unreadCount > 0 && (
            <span className="ml-auto inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-danger px-1.5 text-[11px] font-bold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
};

const VolunteerDashboardLayout = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const unreadCount = useSelector((state) => state.notifications.unreadCount);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Pings the volunteer's live GPS position to the server every ~10s while
  // any delivery is active — see the hook for the exact trigger condition.
  useVolunteerLocation();

  useEffect(() => {
    dispatch(fetchNotifications({ page: 1, limit: 1, countOnly: true }));
  }, [dispatch]);

  const handleLogout = () => {
    // Not awaited: auth state clears synchronously inside the thunk, and
    // navigation must not wait on the server logout call / push unsubscribe.
    dispatch(logout());
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-surface-light dark:bg-surface-dark">
      <div className="mx-auto flex max-w-[1600px]">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col gap-8 overflow-hidden border-r border-secondary-200/70 bg-white/60 px-6 py-8 backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.03] lg:flex">
          <Logo />
          <SidebarContent unreadCount={unreadCount} />
          <div className="mt-auto shrink-0 space-y-3">
            <div className="glass-card flex items-center gap-3 px-4 py-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-bold text-white">
                {user?.name?.charAt(0)?.toUpperCase() || 'V'}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{user?.name}</p>
                <p className="truncate text-xs text-secondary-400 dark:text-slate-500">{user?.email}</p>
              </div>
            </div>
            <button type="button" onClick={handleLogout} className="btn-secondary w-full justify-center">
              <LogOut size={16} aria-hidden="true" />
              {t('nav.logout')}
            </button>
          </div>
        </aside>

        {/* Mobile slide-over nav */}
        <AnimatePresence>
          {mobileNavOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-40 bg-secondary-900/50 backdrop-blur-sm lg:hidden"
                onClick={() => setMobileNavOpen(false)}
              />
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                className="fixed inset-y-0 left-0 z-50 flex w-[80%] max-w-xs flex-col gap-8 overflow-y-auto bg-white px-6 py-8 dark:bg-surface-dark lg:hidden"
              >
                <div className="flex items-center justify-between">
                  <Logo />
                  <button type="button" onClick={() => setMobileNavOpen(false)} aria-label={t('common.close')} className="rounded-lg p-2 text-secondary-500 hover:bg-secondary-100 dark:text-slate-400 dark:hover:bg-white/10">
                    <X size={20} aria-hidden="true" />
                  </button>
                </div>
                <SidebarContent unreadCount={unreadCount} onNavigate={() => setMobileNavOpen(false)} />
                <button type="button" onClick={handleLogout} className="btn-secondary mt-auto shrink-0 w-full justify-center">
                  <LogOut size={16} aria-hidden="true" />
                  {t('nav.logout')}
                </button>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main column */}
        <div className="flex min-h-screen flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-secondary-200/70 bg-white/70 px-5 py-4 backdrop-blur-xl dark:border-white/10 dark:bg-surface-dark/70 sm:px-8">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={t('common.menu')}
              className="grid h-10 w-10 place-items-center rounded-xl border border-secondary-200 text-secondary-600 hover:border-primary hover:text-primary dark:border-white/10 dark:text-slate-300 lg:hidden"
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <div className="hidden sm:block">
              <p className="text-sm text-secondary-400 dark:text-slate-500">{t('dashboard.welcome')},</p>
              <p className="truncate text-lg font-bold text-secondary-900 dark:text-white">{user?.name?.split(' ')[0] || t('auth.volunteer')} 🚴</p>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
          </header>

          <main className="flex-1 px-5 py-6 sm:px-8 sm:py-8">
            <PageTransition>
              <Outlet />
            </PageTransition>
          </main>
        </div>
      </div>
    </div>
  );
};

export default VolunteerDashboardLayout;
