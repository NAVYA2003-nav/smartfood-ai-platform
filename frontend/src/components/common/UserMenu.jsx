import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, LayoutDashboard, LogOut, UserCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { logout } from '../../store/slices/authSlice';

const UserMenu = ({ user }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const handleLogout = () => {
    setOpen(false);
    // Not awaited: auth state clears synchronously inside the thunk, and
    // navigation must not wait on the server logout call / push unsubscribe.
    dispatch(logout());
    navigate('/', { replace: true });
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-xl border border-secondary-200 bg-white/60 px-2.5 py-1.5 text-sm font-semibold text-secondary-700 backdrop-blur transition-colors hover:border-primary hover:text-primary dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:text-accent-300"
      >
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-xs font-bold text-white">
          {user?.name?.charAt(0)?.toUpperCase() || 'U'}
        </span>
        <span className="max-w-[8rem] truncate">{user?.name}</span>
        <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            role="menu"
            className="glass-card absolute right-0 top-full mt-2 w-52 space-y-1 p-2"
          >
            <Link
              to={`/${user.role}/dashboard`}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-secondary-700 hover:bg-primary/10 hover:text-primary dark:text-slate-200 dark:hover:bg-white/10"
            >
              <LayoutDashboard size={16} aria-hidden="true" /> {t('nav.dashboard')}
            </Link>
            {user.role !== 'admin' && (
              <Link
                to={`/${user.role}/profile`}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-secondary-700 hover:bg-primary/10 hover:text-primary dark:text-slate-200 dark:hover:bg-white/10"
              >
                <UserCircle size={16} aria-hidden="true" /> {t('profile.title')}
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-danger hover:bg-danger/10"
            >
              <LogOut size={16} aria-hidden="true" /> {t('nav.logout')}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UserMenu;
