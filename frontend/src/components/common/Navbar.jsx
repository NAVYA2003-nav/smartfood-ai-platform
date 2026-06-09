import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';
import { closeMobileNav, toggleMobileNav } from '../../store/slices/uiSlice';

const NAV_LINKS = [
  { label: 'Home', to: '/', hash: '' },
  { label: 'About', to: '/', hash: '#about' },
  { label: 'Features', to: '/', hash: '#features' },
  { label: 'Impact', to: '/', hash: '#impact' },
  { label: 'Contact', to: '/', hash: '#contact' },
];

const Navbar = () => {
  const dispatch = useDispatch();
  const isOpen = useSelector((state) => state.ui.isMobileNavOpen);
  const user = useSelector((state) => state.auth.user);
  const [scrolled, setScrolled] = useState(false);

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
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={`${link.to}${link.hash}`}
              className="rounded-lg px-4 py-2 text-sm font-medium text-secondary-600 transition-colors duration-200 hover:bg-primary/10 hover:text-primary dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-accent-300"
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <ThemeToggle />
          {user ? (
            <Link to={`/${user.role}/dashboard`} className="btn-primary !px-5 !py-2.5 text-sm">
              Dashboard
            </Link>
          ) : (
            <>
              <NavLink to="/login" className="btn-secondary !px-5 !py-2.5 text-sm">
                Login
              </NavLink>
              <NavLink to="/register" className="btn-primary !px-5 !py-2.5 text-sm">
                Register
              </NavLink>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => dispatch(toggleMobileNav())}
            aria-label="Toggle navigation menu"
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
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={`${link.to}${link.hash}`}
                onClick={() => dispatch(closeMobileNav())}
                className="block rounded-lg px-4 py-2.5 text-sm font-medium text-secondary-700 hover:bg-primary/10 hover:text-primary dark:text-slate-200 dark:hover:bg-white/10"
              >
                {link.label}
              </a>
            ))}
            <div className="mt-2 flex gap-3 border-t border-secondary-200/70 dark:border-white/10 pt-3">
              {user ? (
                <Link
                  to={`/${user.role}/dashboard`}
                  onClick={() => dispatch(closeMobileNav())}
                  className="btn-primary flex-1 text-sm"
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <NavLink
                    to="/login"
                    onClick={() => dispatch(closeMobileNav())}
                    className="btn-secondary flex-1 text-sm"
                  >
                    Login
                  </NavLink>
                  <NavLink
                    to="/register"
                    onClick={() => dispatch(closeMobileNav())}
                    className="btn-primary flex-1 text-sm"
                  >
                    Register
                  </NavLink>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
