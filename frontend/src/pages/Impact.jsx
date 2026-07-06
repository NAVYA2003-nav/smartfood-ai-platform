import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList,
  AreaChart, Area, Legend,
} from 'recharts';
import {
  HandHeart, Soup, Building2, Users, Sparkles, Radio, ArrowRight,
  Leaf, Droplets, Home, Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import PageTransition from '../components/common/PageTransition';
import StatCard from '../components/dashboard/StatCard';
import AnimatedCounter from '../components/landing/AnimatedCounter';
import api from '../services/api';
import useSocket from '../hooks/useSocket';

const PALETTE = ['#16a34a', '#f59e0b', '#0ea5e9', '#a855f7', '#ef4444', '#14b8a6', '#f97316'];

/* ── Environmental metric card ──────────────────────────────────────── */
function EnvCard({ icon: Icon, label, value, suffix = '', color, hint, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="glass-card flex items-start gap-4 p-5"
    >
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color}`}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-extrabold text-secondary-900 dark:text-white">
          <AnimatedCounter value={value || 0} suffix={suffix} />
        </p>
        <p className="mt-0.5 text-sm font-semibold text-secondary-700 dark:text-slate-300">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-secondary-400 dark:text-slate-500">{hint}</p>}
      </div>
    </motion.div>
  );
}

/* ── Progress bar ───────────────────────────────────────────────────── */
function ProgressBar({ t, label, value, target, suffix = '', color = 'from-primary to-accent-400' }) {
  const pct = Math.min(100, Math.round((value / target) * 100)) || 0;
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="font-semibold text-secondary-800 dark:text-white">{label}</span>
        <span className="text-secondary-400 dark:text-slate-500">
          {value?.toLocaleString()}{suffix} / {target?.toLocaleString()}{suffix}
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-secondary-100 dark:bg-white/10">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 1.2, delay: 0.2 }}
          className={`h-full rounded-full bg-gradient-to-r ${color}`}
        />
      </div>
      <p className="mt-1 text-xs text-secondary-400 dark:text-slate-500">{t('impact.pctOfTarget', { pct })}</p>
    </div>
  );
}

/* ── Custom tooltip for timeline chart ─────────────────────────────── */
const TimelineTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-secondary-900 px-4 py-3 text-xs shadow-xl">
      <p className="mb-2 font-bold text-white">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: <span className="font-semibold">{p.value?.toLocaleString()}</span>
        </p>
      ))}
    </div>
  );
};

const Impact = () => {
  const { t } = useTranslation();
  const socket = useSocket();
  const [stats, setStats] = useState(null);
  const [live, setLive] = useState(false);
  const [timeline, setTimeline] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(true);

  const fetchStats = () => {
    api.get('/stats')
      .then(({ data }) => { setStats(data.data); setLive(true); })
      .catch(() => {});
  };

  useEffect(() => {
    fetchStats();

    api.get('/stats/timeline?period=monthly')
      .then(({ data }) => setTimeline(data.data?.timeline || []))
      .catch(() => setTimeline([]))
      .finally(() => setTimelineLoading(false));
  }, []);

  // Optimistic real-time bumps between refetches — resynced by stats:update.
  useEffect(() => {
    if (!socket) return undefined;

    const bumpMeals = (payload) => {
      const meals = Number(payload?.quantity) || 1;
      setStats((prev) => (prev ? {
        ...prev,
        mealsSaved: (prev.mealsSaved || 0) + meals,
        mealsServedToday: (prev.mealsServedToday || 0) + meals,
        co2Prevented: +((((prev.mealsSaved || 0) + meals) * 0.5).toFixed(1)),
        waterSaved: ((prev.mealsSaved || 0) + meals) * 200,
        familiesHelped: Math.round(((prev.mealsSaved || 0) + meals) / 4),
      } : prev));
    };
    const onDeliveryStatus = (payload) => {
      if (payload?.status === 'delivered') bumpMeals(payload);
    };
    // Authoritative resync — fired by the backend whenever a donation is
    // created or a delivery completes (see donationController/volunteerController/qrController).
    const onStatsUpdate = () => fetchStats();

    socket.on('delivery:status', onDeliveryStatus);
    socket.on('stats:update', onStatsUpdate);

    return () => {
      socket.off('delivery:status', onDeliveryStatus);
      socket.off('stats:update', onStatsUpdate);
    };
  }, [socket]);

  const categoryData = (stats?.topCategories || []).map((c) => ({
    name: t(`donation.categories.${c.category}`, c.category),
    meals: c.meals,
  }));

  const meals = stats?.mealsSaved || 0;
  const co2 = stats?.co2Prevented ?? +(meals * 0.5).toFixed(1);
  const water = stats?.waterSaved ?? meals * 200;
  const families = stats?.familiesHelped ?? Math.round(meals / 4);
  const foodWasteKg = stats?.foodWasteKg ?? Math.round(meals * 0.35);

  return (
    <PageTransition className="relative min-h-screen overflow-hidden bg-surface-light dark:bg-surface-dark">
      <Helmet>
        <title>Our Impact — SmartFood AI</title>
        <meta
          name="description"
          content="Real-time impact metrics from SmartFood AI: meals served, food saved from waste, CO₂ prevented, water saved, active NGOs and volunteers."
        />
        <link rel="canonical" href="https://smartfoodai.app/impact" />
      </Helmet>

      <Navbar />

      <main className="mx-auto max-w-7xl px-6 pb-24 pt-32">
        {/* ── Hero ── */}
        <div className="text-center">
          {live && (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-success">
              <Radio size={12} className="animate-pulse" aria-hidden="true" /> {t('impact.liveData')}
            </div>
          )}
          <h1 className="text-3xl font-extrabold text-secondary-900 dark:text-white sm:text-5xl">
            {t('impact.titleLive')}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm text-secondary-500 dark:text-slate-400 sm:text-base">
            {t('impact.heroSubtitle')}
          </p>
        </div>

        {/* ── Core platform stats ── */}
        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label={`${t('impact.meals')} (${t('common.allTime')})`} value={stats?.mealsSaved} suffix="+" icon={Soup} tone="primary" hint={t('impact.hints.mealsAllTime')} />
          <StatCard label={t('impact.mealsToday')} value={stats?.mealsServedToday} icon={Sparkles} tone="success" hint={t('impact.hints.mealsToday')} />
          <StatCard label={t('impact.foodSaved')} value={stats ? Math.max(stats.foodSavedKg / 1000, 0) : 0} suffix=" tons" icon={HandHeart} tone="warning" hint={t('impact.hints.foodSaved')} />
          <StatCard label={t('impact.activeNgos')} value={stats?.totalNGOs} suffix="+" icon={Building2} tone="accent" hint={t('impact.hints.ngos')} />
          <StatCard label={t('impact.activeVolunteers')} value={stats?.totalVolunteers} suffix="+" icon={Users} tone="primary" hint={t('impact.hints.volunteers')} />
          <StatCard label={t('impact.activeDonors')} value={stats?.totalDonors} suffix="+" icon={HandHeart} tone="success" hint={t('impact.hints.donors')} />
        </div>

        {/* ── Environmental impact section ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mt-14"
        >
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-success/10">
              <Leaf size={20} className="text-success" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-secondary-900 dark:text-white">{t('impact.envImpact')}</h2>
              <p className="text-sm text-secondary-400 dark:text-slate-500">
                {t('impact.envSubtitle')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <EnvCard
              icon={Leaf}
              label={t('impact.co2')}
              value={co2}
              suffix=" kg"
              color="bg-success/10 text-success"
              hint={t('impact.envHints.co2')}
              delay={0.05}
            />
            <EnvCard
              icon={Droplets}
              label={t('impact.water')}
              value={water}
              suffix=" L"
              color="bg-blue-500/10 text-blue-500"
              hint={t('impact.envHints.water')}
              delay={0.1}
            />
            <EnvCard
              icon={Home}
              label={t('impact.families')}
              value={families}
              color="bg-accent/10 text-primary"
              hint={t('impact.envHints.families')}
              delay={0.15}
            />
            <EnvCard
              icon={Trash2}
              label={t('impact.foodWaste')}
              value={foodWasteKg}
              suffix=" kg"
              color="bg-warning/10 text-warning"
              hint={t('impact.envHints.foodWaste')}
              delay={0.2}
            />
          </div>

          {/* Progress toward goals */}
          <div className="mt-6 glass-card p-6 space-y-5">
            <h3 className="text-base font-bold text-secondary-900 dark:text-white">{t('impact.progressGoals')}</h3>
            <ProgressBar
              t={t}
              label={t('impact.meals')}
              value={meals}
              target={50000}
              color="from-primary to-violet-400"
            />
            <ProgressBar
              t={t}
              label={t('impact.co2')}
              value={co2}
              target={10000}
              suffix=" kg"
              color="from-success to-emerald-400"
            />
            <ProgressBar
              t={t}
              label={t('impact.families')}
              value={families}
              target={5000}
              color="from-blue-500 to-cyan-400"
            />
            <ProgressBar
              t={t}
              label={t('impact.foodWaste')}
              value={foodWasteKg}
              target={20000}
              suffix=" kg"
              color="from-warning to-orange-400"
            />
          </div>
        </motion.div>

        {/* ── Monthly trends chart ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          className="mt-10 glass-card p-6"
        >
          <h2 className="mb-5 text-lg font-bold text-secondary-900 dark:text-white">
            {t('impact.monthlyTrend')}
          </h2>

          {timelineLoading ? (
            <div className="h-64 animate-pulse rounded-xl bg-secondary-100 dark:bg-white/5" />
          ) : timeline.length === 0 ? (
            <p className="py-16 text-center text-sm text-secondary-400 dark:text-slate-500">
              {t('impact.timelineEmpty')}
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={timeline} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                <defs>
                  <linearGradient id="gradMeals" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#863bff" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#863bff" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradDonations" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis
                  dataKey="period"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}
                />
                <Tooltip content={<TimelineTooltip />} />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: 12, paddingTop: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="meals"
                  name={t('impact.meals')}
                  stroke="#863bff"
                  strokeWidth={2}
                  fill="url(#gradMeals)"
                  dot={false}
                  activeDot={{ r: 4 }}
                />
                <Area
                  type="monotone"
                  dataKey="donations"
                  name={t('impact.donationsLabel')}
                  stroke="#16a34a"
                  strokeWidth={2}
                  fill="url(#gradDonations)"
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* ── Category chart + NGO list ── */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="glass-card p-5 lg:col-span-2">
            <h2 className="mb-4 text-lg font-bold text-secondary-900 dark:text-white">{t('impact.byCategory')}</h2>
            {categoryData.length === 0 ? (
              <p className="py-10 text-center text-sm text-secondary-400 dark:text-slate-500">
                {t('impact.categoryEmpty')}
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={categoryData} margin={{ top: 20, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(v) => [v.toLocaleString(), t('impact.meals')]}
                    contentStyle={{ background: '#0F172A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }}
                    labelStyle={{ color: '#fff', fontWeight: 700, marginBottom: 4 }}
                    itemStyle={{ color: '#94a3b8' }}
                    cursor={{ fill: 'rgba(226,55,68,0.05)' }}
                  />
                  <Bar dataKey="meals" name={t('impact.meals')} radius={[6, 6, 0, 0]}>
                    {categoryData.map((entry, i) => (
                      <Cell key={entry.name} fill={PALETTE[i % PALETTE.length]} />
                    ))}
                    <LabelList dataKey="meals" position="top" style={{ fontSize: 10, fill: '#64748B', fontWeight: 600 }} formatter={(v) => v > 0 ? v.toLocaleString() : ''} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="glass-card p-5">
            <h2 className="mb-4 inline-flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
              <Building2 size={18} className="text-primary" aria-hidden="true" /> {t('impact.ngoPartners')}
            </h2>
            {(stats?.activeNgoNames || []).length === 0 ? (
              <p className="py-6 text-center text-sm text-secondary-400 dark:text-slate-500">
                {t('impact.ngoEmpty')}
              </p>
            ) : (
              <ul className="space-y-2">
                {stats.activeNgoNames.map((name) => (
                  <motion.li
                    key={name}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-2.5 rounded-xl border border-secondary-200/60 bg-white/40 px-3.5 py-2.5 text-sm font-medium text-secondary-800 dark:border-white/5 dark:bg-white/[0.02] dark:text-slate-100"
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                      <Building2 size={13} aria-hidden="true" />
                    </span>
                    {name}
                  </motion.li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* ── Bottom CTA ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-16 overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F172A] to-[#1E293B] px-8 py-10 text-center"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/20">
            <HandHeart size={22} className="text-primary" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-extrabold text-white sm:text-2xl">
            <AnimatedCounter value={stats?.totalDonations || 0} suffix={t('impact.donationsSuffix')} /> {t('impact.andCounting')}
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-slate-400">
            {t('impact.ctaParagraph')}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link to="/register" className="btn-primary !px-6 !py-2.5 text-sm">
              <ArrowRight size={16} aria-hidden="true" /> {t('impact.getInvolved')}
            </Link>
            <Link to="/download-app" className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10">
              {t('impact.downloadTheApp')}
            </Link>
          </div>
        </motion.div>
      </main>

      <Footer />
    </PageTransition>
  );
};

export default Impact;
