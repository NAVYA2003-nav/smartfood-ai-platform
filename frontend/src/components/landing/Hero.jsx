import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../../services/api';

const LIVE_EVENTS = [
  { label: 'Donation matched!', detail: 'Green Leaf Restaurant → Asha NGO', tone: 'success', delay: 0.2, pos: 'top-10 -left-4 sm:-left-10' },
  { label: 'Volunteer en route', detail: 'Ravi · 4 mins away 🛵', tone: 'primary', delay: 0.4, pos: 'top-40 -right-4 sm:-right-12' },
  { label: 'Meals delivered today', detail: '12,480 and counting 🍱', tone: 'accent', delay: 0.6, pos: 'bottom-10 left-1/4 sm:left-6' },
];

const toneCls = {
  success: 'text-success bg-success/10 border-success/20',
  primary: 'text-primary bg-primary/10 border-primary/20',
  accent: 'text-orange-600 bg-orange/10 border-orange/20',
};

const ROLES = [
  { role: 'donor', emoji: '🏪', label: 'Restaurant / Hotel', action: 'Donate surplus food' },
  { role: 'ngo', emoji: '🏢', label: 'NGO / Trust', action: 'Request food for beneficiaries' },
  { role: 'volunteer', emoji: '🛵', label: 'Volunteer', action: 'Help with pickups & delivery' },
];

const TRUST_LOGOS = ['AI-Powered', 'Real-time GPS', 'Zero Commission', 'FSSAI Compliant', '100% Free'];

const FALLBACK = { mealsSaved: 2400000, totalNGOs: 320, totalVolunteers: 1950, totalDonors: 5400 };

export default function Hero() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get('/stats').then(({ data }) => setStats(data.data)).catch(() => {});
  }, []);

  const d = stats || FALLBACK;
  const onlineCount = stats ? (d.totalDonors || 0) + (d.totalNGOs || 0) + (d.totalVolunteers || 0) : null;
  const mealsDisplay = d.mealsSaved >= 1000000
    ? `${(d.mealsSaved / 1000000).toFixed(1)}M+`
    : `${Math.round(d.mealsSaved / 1000)}K+`;
  const communityCount = onlineCount ? onlineCount.toLocaleString() : '8,500+';

  return (
    <section id="home" className="relative overflow-hidden pb-24 pt-36 sm:pt-48">
      {/* Animated gradient mesh background */}
      <div className="pointer-events-none absolute inset-0 bg-hero-gradient" />
      <div className="pointer-events-none absolute -top-48 left-1/2 h-[44rem] w-[44rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-96 w-96 rounded-full bg-orange/10 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -left-24 h-72 w-72 rounded-full bg-accent/8 blur-3xl" />

      {/* Animated mesh grid overlay */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.015] dark:opacity-[0.04]"
        style={{ backgroundImage: 'linear-gradient(#E23744 1px, transparent 1px), linear-gradient(90deg, #E23744 1px, transparent 1px)', backgroundSize: '60px 60px' }}
      />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-20 px-6 lg:grid-cols-2">
        {/* ── Left copy ─────────────────────────────────────────── */}
        <motion.div initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}>
          {/* Live badge */}
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}>
            <span className="inline-flex items-center gap-2 rounded-full border border-success/25 bg-success/8 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-success">
              <span className="h-2 w-2 animate-pulse rounded-full bg-success" />
              {onlineCount !== null ? `${onlineCount.toLocaleString()} users on the platform` : 'AI-Powered Food Redistribution'}
            </span>
          </motion.div>

          <h1 className="mt-6 text-5xl font-extrabold leading-[1.06] tracking-[-0.02em] text-secondary-900 dark:text-white sm:text-6xl lg:text-[4.2rem]">
            Turn Food Waste<br />
            Into <span className="gradient-text">Saved Lives.</span>
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-relaxed text-secondary-500 dark:text-slate-400">
            SmartFood AI connects restaurants, hotels and catering services with NGOs and volunteers in real time —
            powered by AI matching, hunger prediction and live GPS tracking.
          </p>

          {/* CTA buttons */}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register?role=donor" className="btn-primary text-base px-7 py-3.5">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg>
              Donate Food
            </Link>
            <Link to="/register?role=ngo" className="btn-secondary text-base px-7 py-3.5">
              Request Food
            </Link>
            <Link to="/donate-money" className="btn-accent text-base px-7 py-3.5">
              💝 Donate Money
            </Link>
          </div>

          {/* Trust bar */}
          <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2">
            {TRUST_LOGOS.map((t) => (
              <span key={t} className="flex items-center gap-1.5 text-xs font-semibold text-secondary-400 dark:text-slate-500">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-success"><path d="M5 13 9 17 19 7" /></svg>
                {t}
              </span>
            ))}
          </div>

          {/* Social proof */}
          <div className="mt-8 flex items-center gap-4">
            <div className="flex -space-x-3">
              {['D', 'N', 'V', 'A', '+'].map((l, i) => (
                <span key={l} className="grid h-10 w-10 place-items-center rounded-full border-2 border-white dark:border-secondary-900 bg-brand-gradient text-xs font-bold text-white" style={{ zIndex: 10 - i }}>
                  {l}
                </span>
              ))}
            </div>
            <p className="text-sm text-secondary-500 dark:text-slate-400">
              <span className="font-bold text-secondary-900 dark:text-white">{communityCount}</span> donors, NGOs &amp; volunteers reducing food waste
            </p>
          </div>
        </motion.div>

        {/* ── Right visual ──────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="relative mx-auto w-full max-w-md lg:max-w-none"
        >
          {/* Main app card */}
          <div className="glass-card relative overflow-hidden p-8">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/12 via-transparent to-orange/12" />
            <div className="relative">
              {/* Header */}
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-secondary-400 dark:text-slate-500">Live Impact</p>
                  <p className="mt-1 text-3xl font-extrabold gradient-text">{mealsDisplay} meals</p>
                  <p className="text-sm text-secondary-500 dark:text-slate-400">served this year via SmartFood AI</p>
                </div>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-gradient shadow-glow text-2xl">🍱</span>
              </div>

              {/* Role cards */}
              <div className="space-y-3">
                {ROLES.map((r, i) => (
                  <motion.div
                    key={r.role}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + i * 0.1 }}
                    className="flex items-center gap-3 rounded-xl border border-white/40 dark:border-white/8 bg-white/60 dark:bg-white/5 px-4 py-3 backdrop-blur-md"
                  >
                    <span className="text-2xl">{r.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-secondary-900 dark:text-white truncate">{r.label}</p>
                      <p className="text-xs text-secondary-500 dark:text-slate-400 truncate">{r.action}</p>
                    </div>
                    <Link
                      to={`/register?role=${r.role}`}
                      className="flex-shrink-0 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/20 transition-colors"
                    >
                      Join →
                    </Link>
                  </motion.div>
                ))}
              </div>

              {/* Bottom stat strip */}
              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/20 dark:border-white/8 pt-5">
                {[
                  { label: 'Cities', value: '42+' },
                  { label: 'NGOs', value: `${d.totalNGOs}+` },
                  { label: 'Volunteers', value: `${d.totalVolunteers.toLocaleString()}+` },
                ].map((s) => (
                  <div key={s.label} className="text-center">
                    <p className="text-lg font-extrabold text-secondary-900 dark:text-white">{s.value}</p>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-secondary-400 dark:text-slate-500">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Floating event cards */}
          {LIVE_EVENTS.map((c) => (
            <motion.div
              key={c.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: c.delay }}
              className={`glass-card absolute hidden w-54 p-4 sm:block ${c.pos}`}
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
}
