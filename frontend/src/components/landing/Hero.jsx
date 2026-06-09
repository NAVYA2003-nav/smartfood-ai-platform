import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const FLOATING_CARDS = [
  { label: 'Donation matched', detail: 'Green Leaf Restaurant → Asha NGO', tone: 'success', delay: 0.2, position: 'top-10 -left-6 sm:-left-10' },
  { label: 'On the way', detail: 'Volunteer Aman · 6 mins away', tone: 'primary', delay: 0.4, position: 'bottom-16 -right-6 sm:-right-12' },
  { label: 'Meals delivered today', detail: '12,480 and counting', tone: 'accent', delay: 0.6, position: 'bottom-0 left-1/4 sm:left-10' },
];

const toneClasses = {
  success: 'text-success bg-success/10',
  primary: 'text-primary bg-primary/10',
  accent: 'text-accent bg-accent/10',
};

const Hero = () => (
  <section id="home" className="relative overflow-hidden pb-20 pt-36 sm:pt-44">
    <div className="pointer-events-none absolute inset-0 bg-hero-gradient" />
    <div className="pointer-events-none absolute -top-32 left-1/2 h-[32rem] w-[32rem] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
    <div className="pointer-events-none absolute bottom-0 right-0 h-80 w-80 rounded-full bg-accent/15 blur-3xl" />

    <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-16 px-6 lg:grid-cols-2">
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
          <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
          AI-Powered Food Redistribution
        </span>

        <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-secondary-900 dark:text-white sm:text-5xl lg:text-6xl">
          Reduce Food Waste.<br />
          <span className="bg-gradient-to-r from-primary via-primary-600 to-accent bg-clip-text text-transparent">Feed Lives.</span>
        </h1>

        <p className="mt-6 max-w-xl text-base leading-relaxed text-secondary-500 dark:text-slate-400 sm:text-lg">
          SmartFood AI connects restaurants, hotels and caterers with NGOs and volunteers in real time —
          using AI matching, hunger prediction and live tracking to turn surplus food into meals before it ever
          goes to waste.
        </p>

        <div className="mt-8 flex flex-wrap gap-4">
          <Link to="/register?role=donor" className="btn-primary">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Donate Food
          </Link>
          <Link to="/register?role=ngo" className="btn-secondary">
            Request Food
          </Link>
          <Link to="/register?role=volunteer" className="btn-accent">
            Become a Volunteer
          </Link>
        </div>

        <div className="mt-10 flex items-center gap-6">
          <div className="flex -space-x-3">
            {['DR', 'NG', 'VL', 'AD'].map((initials, i) => (
              <span
                key={initials}
                className="grid h-10 w-10 place-items-center rounded-full border-2 border-white dark:border-secondary-900 bg-gradient-to-br from-primary to-accent text-xs font-bold text-white"
                style={{ zIndex: 10 - i }}
              >
                {initials}
              </span>
            ))}
          </div>
          <p className="text-sm text-secondary-500 dark:text-slate-400">
            <span className="font-bold text-secondary-900 dark:text-white">8,500+</span> donors, NGOs &amp; volunteers
            already reducing waste together
          </p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, delay: 0.15 }}
        className="relative mx-auto w-full max-w-md lg:max-w-none"
      >
        <div className="glass-card relative aspect-[4/5] overflow-hidden p-8 sm:aspect-square lg:aspect-[4/5]">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-accent/20" />
          <div className="relative flex h-full flex-col justify-between">
            <div>
              <p className="text-sm font-semibold text-secondary-400 dark:text-slate-400">Live Impact Snapshot</p>
              <p className="mt-2 text-4xl font-extrabold text-secondary-900 dark:text-white">2.4M+ meals</p>
              <p className="text-sm text-secondary-500 dark:text-slate-400">served through SmartFood AI this year</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Food Saved', value: '186 tons' },
                { label: 'Active NGOs', value: '320' },
                { label: 'Volunteers', value: '1,950' },
                { label: 'Cities Covered', value: '42' },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-white/40 dark:border-white/10 bg-white/50 dark:bg-white/5 p-3 backdrop-blur-md">
                  <p className="text-lg font-bold text-secondary-900 dark:text-white">{stat.value}</p>
                  <p className="text-xs text-secondary-500 dark:text-slate-400">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {FLOATING_CARDS.map((card) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: card.delay }}
            className={`glass-card absolute hidden w-56 p-4 sm:block ${card.position}`}
          >
            <span className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${toneClasses[card.tone]}`}>
              {card.label}
            </span>
            <p className="mt-2 text-sm font-semibold text-secondary-800 dark:text-slate-100">{card.detail}</p>
          </motion.div>
        ))}
      </motion.div>
    </div>
  </section>
);

export default Hero;
