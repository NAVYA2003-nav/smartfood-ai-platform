import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const FLOATING_CARDS = [
  { label: 'Donation matched!', detail: 'Green Leaf Restaurant → Asha NGO', tone: 'success', delay: 0.2, pos: 'top-10 -left-4 sm:-left-8' },
  { label: 'Volunteer en route', detail: 'Ravi · 4 mins away 🛵', tone: 'primary', delay: 0.4, pos: 'bottom-16 -right-4 sm:-right-10' },
  { label: 'Meals delivered today', detail: '12,480 and counting 🍱', tone: 'accent', delay: 0.6, pos: 'bottom-0 left-1/4 sm:left-8' },
];

const toneCls = {
  success: 'text-success-600 bg-success/10 border-success/20',
  primary: 'text-primary bg-primary/10 border-primary/20',
  accent:  'text-orange-600 bg-orange/10 border-orange/20',
};

const STATS = [
  { label: 'Food Saved', value: '186 tons' },
  { label: 'Active NGOs',  value: '320+' },
  { label: 'Volunteers',   value: '1,950+' },
  { label: 'Cities',       value: '42' },
];

const Hero = () => (
  <section id="home" className="relative overflow-hidden pb-20 pt-36 sm:pt-44">
    {/* Background blobs */}
    <div className="pointer-events-none absolute inset-0 bg-hero-gradient" />
    <div className="pointer-events-none absolute -top-40 left-1/2 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-primary/12 blur-3xl" />
    <div className="pointer-events-none absolute bottom-0 right-0 h-80 w-80 rounded-full bg-orange/12 blur-3xl" />
    <div className="pointer-events-none absolute top-1/3 -left-20 h-60 w-60 rounded-full bg-accent/10 blur-3xl" />

    <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-16 px-6 lg:grid-cols-2">
      {/* Left copy */}
      <motion.div initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/8 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
          <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
          AI-Powered Food Redistribution
        </span>

        <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-secondary-900 dark:text-white sm:text-5xl lg:text-6xl">
          Reduce Food Waste.<br />
          <span className="gradient-text">Feed Lives.</span>
        </h1>

        <p className="mt-6 max-w-xl text-base leading-relaxed text-secondary-500 dark:text-slate-400 sm:text-lg">
          SmartFood AI connects restaurants, hotels and caterers with NGOs and volunteers in real time —
          using AI matching, hunger prediction and live GPS tracking.
        </p>

        <div className="mt-8 flex flex-wrap gap-4">
          <Link to="/register?role=donor" className="btn-primary">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg>
            Donate Food
          </Link>
          <Link to="/register?role=ngo" className="btn-secondary">Request Food</Link>
          <Link to="/donate-money" className="btn-accent">
            💝 Donate Money
          </Link>
        </div>

        {/* Social proof */}
        <div className="mt-10 flex items-center gap-5">
          <div className="flex -space-x-3">
            {['D', 'N', 'V', 'A'].map((l, i) => (
              <span key={l} className="grid h-10 w-10 place-items-center rounded-full border-2 border-white dark:border-secondary-900 bg-brand-gradient text-xs font-bold text-white" style={{ zIndex: 10 - i }}>
                {l}
              </span>
            ))}
          </div>
          <p className="text-sm text-secondary-500 dark:text-slate-400">
            <span className="font-bold text-secondary-900 dark:text-white">8,500+</span> donors, NGOs &amp; volunteers reducing waste
          </p>
        </div>
      </motion.div>

      {/* Right visual */}
      <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.15 }} className="relative mx-auto w-full max-w-md lg:max-w-none">
        <div className="glass-card relative aspect-[4/5] overflow-hidden p-8 sm:aspect-square lg:aspect-[4/5]">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-transparent to-orange/15" />
          <div className="relative flex h-full flex-col justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-secondary-400 dark:text-slate-400">Live Impact Snapshot</p>
              <p className="mt-2 text-4xl font-extrabold gradient-text">2.4M+ meals</p>
              <p className="text-sm text-secondary-500 dark:text-slate-400">served through SmartFood AI this year</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {STATS.map((s) => (
                <div key={s.label} className="rounded-xl border border-white/40 dark:border-white/10 bg-white/60 dark:bg-white/5 p-3.5 backdrop-blur-md transition-all hover:bg-white/80 dark:hover:bg-white/10">
                  <p className="text-xl font-extrabold text-secondary-900 dark:text-white">{s.value}</p>
                  <p className="text-xs text-secondary-500 dark:text-slate-400">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {FLOATING_CARDS.map((c) => (
          <motion.div key={c.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: c.delay }}
            className={`glass-card absolute hidden w-52 p-4 sm:block ${c.pos}`}
          >
            <span className={`inline-block rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${toneCls[c.tone]}`}>
              {c.label}
            </span>
            <p className="mt-1.5 text-sm font-semibold text-secondary-800 dark:text-slate-100">{c.detail}</p>
          </motion.div>
        ))}
      </motion.div>
    </div>
  </section>
);

export default Hero;
