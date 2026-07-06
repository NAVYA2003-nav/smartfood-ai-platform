import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  Users,
  Soup,
  Building2,
  HandHeart,
  Truck,
  FileText,
  BarChart3,
  ScrollText,
  AlertTriangle,
  Activity,
  Radio,
  MapPin,
  Brain,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import Logo from '../common/Logo';
import ThemeToggle from '../common/ThemeToggle';
import LanguageSwitcher from '../common/LanguageSwitcher';
import PageTransition from '../common/PageTransition';
import { logout } from '../../store/slices/authSlice';

const NAV_ITEMS = [
  { to: '/admin/dashboard', labelKey: 'dashboard.overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', labelKey: 'admin.users', icon: Users },
  { to: '/admin/ngos', labelKey: 'admin.ngos', icon: Building2 },
  { to: '/admin/volunteers', labelKey: 'admin.volunteers', icon: HandHeart },
  { to: '/admin/donations', labelKey: 'admin.donations', icon: Soup },
  { to: '/admin/deliveries', labelKey: 'admin.deliveries', icon: Truck },
  { to: '/admin/live-map', labelKey: 'admin.liveMap', icon: MapPin },
  { to: '/admin/command-center', labelKey: 'admin.commandCenter', icon: Radio },
  { to: '/admin/analytics', labelKey: 'admin.analytics', icon: BarChart3 },
  { to: '/admin/reports', labelKey: 'admin.reports', icon: FileText },
  { to: '/admin/audit-logs', labelKey: 'admin.auditLogs', icon: ScrollText },
  { to: '/admin/error-logs', labelKey: 'admin.errorLogs', icon: AlertTriangle },
  { to: '/admin/system-health', labelKey: 'admin.systemHealth', icon: Activity },
  { to: '/admin/ai-center', labelKey: 'admin.aiCenter', icon: Brain },
  { to: '/admin/import', labelKey: 'admin.importData', icon: Upload },
];

const navLinkClasses = ({ isActive }) =>
  `group relative flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
    isActive
      ? 'bg-primary text-white shadow-glow'
      : 'text-secondary-600 hover:bg-primary/10 hover:text-primary dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-accent-300'
  }`;

const SidebarContent = ({ onNavigate }) => {
  const { t } = useTranslation();
  return (
    <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
      {NAV_ITEMS.map(({ to, labelKey, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={navLinkClasses} onClick={onNavigate}>
          <Icon size={18} aria-hidden="true" />
          <span>{t(labelKey)}</span>
        </NavLink>
      ))}
    </nav>
  );
};

const AdminDashboardLayout = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleLogout = () => {
    // Not awaited: auth state clears synchronously inside the thunk, and
    // navigation must not wait on the server logout call / push unsubscribe.
    dispatch(logout());
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-surface-light dark:bg-surface-dark">
      <div className="mx-auto flex max-w-[1700px]">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col gap-6 overflow-hidden border-r border-secondary-200/70 bg-white/60 px-6 py-8 backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.03] lg:flex">
          <Logo />
          <p className="-mt-4 shrink-0 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <ShieldCheck size={14} aria-hidden="true" /> {t('admin.operationsTag')}
          </p>
          <SidebarContent />
          <div className="mt-auto shrink-0 space-y-3">
            <div className="glass-card flex items-center gap-3 px-4 py-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-bold text-white">
                {user?.name?.charAt(0)?.toUpperCase() || 'A'}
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
                className="fixed inset-y-0 left-0 z-50 flex w-[80%] max-w-xs flex-col gap-6 overflow-y-auto bg-white px-6 py-8 dark:bg-surface-dark lg:hidden"
              >
                <div className="flex items-center justify-between">
                  <Logo />
                  <button type="button" onClick={() => setMobileNavOpen(false)} aria-label={t('common.close')} className="rounded-lg p-2 text-secondary-500 hover:bg-secondary-100 dark:text-slate-400 dark:hover:bg-white/10">
                    <X size={20} aria-hidden="true" />
                  </button>
                </div>
                <SidebarContent onNavigate={() => setMobileNavOpen(false)} />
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
              <p className="text-sm text-secondary-400 dark:text-slate-500">{t('admin.opsCenter')}</p>
              <p className="truncate text-lg font-bold text-secondary-900 dark:text-white">
                {t('admin.welcomeName', { name: user?.name?.split(' ')[0] || t('admin.roleLabel') })} 🛡️
              </p>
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

export default AdminDashboardLayout;
