import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';

const HIGHLIGHTS = [
  { title: 'AI-Matched Donations', desc: 'Surplus food is matched to the right NGO in seconds using priority scoring.' },
  { title: 'Real-Time Tracking', desc: 'Follow every delivery live on the map, just like your favourite delivery app.' },
  { title: 'Hunger Prediction', desc: 'Predictive analytics highlight hunger hotspots before they become crises.' },
];

const AuthLayout = ({ title, subtitle, children, footer }) => (
  <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surface-light px-4 py-28 dark:bg-surface-dark sm:px-6">
    <div className="pointer-events-none absolute inset-0 bg-hero-gradient" />
    <div className="pointer-events-none absolute -left-32 top-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl animate-float" />
    <div className="pointer-events-none absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-accent/20 blur-3xl animate-float" />

    <div className="absolute left-4 top-4 z-10 flex w-[calc(100%-2rem)] items-center justify-between sm:left-6 sm:w-[calc(100%-3rem)]">
      <Logo />
      <ThemeToggle />
    </div>

    <div className="relative z-10 grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-3xl lg:grid-cols-2">
      {/* Left informational panel */}
      <motion.div
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
        className="hidden flex-col justify-between bg-gradient-to-br from-primary via-primary-700 to-accent-700 p-10 text-white lg:flex"
      >
        <div>
          <h2 className="text-3xl font-extrabold leading-tight">Reduce Food Waste.<br />Feed Lives.</h2>
          <p className="mt-3 text-sm text-white/80">
            Join thousands of donors, NGOs and volunteers building a smarter, AI-powered food redistribution network.
          </p>
        </div>
        <ul className="space-y-5">
          {HIGHLIGHTS.map((item) => (
            <li key={item.title} className="flex gap-3">
              <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/15 backdrop-blur-md">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m5 13 4 4L19 7" />
                </svg>
              </span>
              <div>
                <p className="font-semibold">{item.title}</p>
                <p className="text-sm text-white/75">{item.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </motion.div>

      {/* Right form panel */}
      <motion.div
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="glass-card flex flex-col justify-center p-8 sm:p-10 lg:rounded-l-none"
      >
        <h1 className="text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">{subtitle}</p>}

        <div className="mt-8">{children}</div>

        {footer && <div className="mt-6 text-center text-sm text-secondary-500 dark:text-slate-400">{footer}</div>}
      </motion.div>
    </div>

    <Link
      to="/"
      className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 text-xs font-medium text-secondary-400 transition-colors hover:text-primary dark:text-slate-500 dark:hover:text-accent-300"
    >
      ← Back to home
    </Link>
  </div>
);

export default AuthLayout;
