import { useCallback, useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { Trophy, Medal, Truck, Heart, Users, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useTranslation } from 'react-i18next';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import PageTransition from '../components/common/PageTransition';
import { fetchLeaderboard } from '../store/slices/rewardsSlice';
import useSocket from '../hooks/useSocket';

const ROLE_TABS_BASE = [
  { key: 'donor',     tKey: 'leaderboard.topDonors',     icon: Heart,  color: '#22c55e', metric: 'donations',  metricKey: 'leaderboard.donations' },
  { key: 'volunteer', tKey: 'leaderboard.topVolunteers',  icon: Truck,  color: '#863bff', metric: 'deliveries', metricKey: 'leaderboard.deliveries' },
  { key: 'ngo',       tKey: 'leaderboard.topNgos',        icon: Users,  color: '#0ea5e9', metric: 'meals',      metricKey: 'leaderboard.meals' },
];

const PERIODS_BASE = [
  { key: 'weekly',   tKey: 'common.weekly' },
  { key: 'monthly',  tKey: 'common.monthly' },
  { key: 'all-time', tKey: 'common.allTime' },
];

const RANK_MEDALS = { 1: '🥇', 2: '🥈', 3: '🥉' };
const RANK_BG = {
  1: 'bg-gradient-to-r from-yellow-400/20 to-yellow-600/10 border-yellow-400/40',
  2: 'bg-gradient-to-r from-slate-300/20 to-slate-400/10 border-slate-300/40',
  3: 'bg-gradient-to-r from-amber-600/20 to-amber-700/10 border-amber-600/40',
};

function initials(name = '') {
  return name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
}

function MetricLabel({ t, role, entry }) {
  if (role === 'donor')     return <span>{entry.metrics?.donations ?? 0} {t('leaderboard.donations')} · {(entry.metrics?.meals ?? 0).toLocaleString()} {t('leaderboard.meals')}</span>;
  if (role === 'volunteer') return <span>{entry.metrics?.deliveries ?? 0} {t('leaderboard.deliveries')} · ⭐ {(entry.metrics?.rating ?? 0).toFixed(1)}</span>;
  if (role === 'ngo')       return <span>{(entry.metrics?.meals ?? 0).toLocaleString()} {t('leaderboard.meals')} · {(entry.metrics?.beneficiaries ?? 0).toLocaleString()} {t('leaderboard.helped')}</span>;
  return null;
}

function RowSkeleton() {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-secondary-100 bg-white/50 p-4 dark:border-white/10 dark:bg-white/[0.03] animate-pulse">
      <div className="h-8 w-8 rounded-full bg-secondary-200 dark:bg-white/10" />
      <div className="h-10 w-10 rounded-full bg-secondary-200 dark:bg-white/10" />
      <div className="flex-1 space-y-2">
        <div className="h-3 w-32 rounded bg-secondary-200 dark:bg-white/10" />
        <div className="h-3 w-24 rounded bg-secondary-200 dark:bg-white/10" />
      </div>
      <div className="h-6 w-16 rounded bg-secondary-200 dark:bg-white/10" />
    </div>
  );
}

export default function Leaderboard() {
  const dispatch = useDispatch();
  const socket = useSocket();
  const { t } = useTranslation();
  const userId = useSelector((s) => s.auth.user?._id?.toString());
  const { leaderboard, leaderboardStatus, leaderboardPagination } = useSelector((s) => s.rewards);

  const [activeRole, setActiveRole] = useState('donor');
  const [activePeriod, setActivePeriod] = useState('all-time');
  const [page, setPage] = useState(1);

  const ROLE_TABS = ROLE_TABS_BASE.map((tab) => ({ ...tab, label: t(tab.tKey), metricLabel: t(tab.metricKey) }));
  const PERIODS = PERIODS_BASE.map((p) => ({ ...p, label: t(p.tKey) }));

  const load = useCallback(() => {
    dispatch(fetchLeaderboard({ role: activeRole, period: activePeriod, page }));
  }, [dispatch, activeRole, activePeriod, page]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!socket) return;
    socket.on('leaderboard:update', load);
    return () => socket.off('leaderboard:update', load);
  }, [socket, load]);

  const tab = ROLE_TABS.find((t) => t.key === activeRole);
  const entries = leaderboard[activeRole + 's'] ?? [];
  const pagination = leaderboardPagination[activeRole + 's'];
  const limit = pagination?.limit || 20;
  // Every entry on this page's absolute rank = how many entries precede it
  // across earlier pages, plus its position on this one.
  const rankOffset = (page - 1) * limit;
  // Top-3 podium chart only makes sense for the actual #1-3, i.e. page 1.
  const top3 = page === 1 ? entries.slice(0, 3) : [];
  const loading = leaderboardStatus === 'loading';

  const chartData = top3.map((e, i) => ({
    name: e.name?.split(' ')[0] ?? `#${i + 1}`,
    score: e.score ?? 0,
  }));
  const barColors = ['#FFD700', '#C0C0C0', '#CD7F32'];

  return (
    <PageTransition>
      <Helmet>
        <title>Leaderboard | SmartFood AI</title>
        <meta name="description" content="Live leaderboard — top donors, volunteers and NGOs making an impact." />
      </Helmet>

      <Navbar />

      <main className="mx-auto max-w-4xl px-6 pb-28 pt-36">
        {/* Hero */}
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-brand-gradient shadow-glow">
            <Trophy size={40} className="text-white" />
          </div>
          <h1 className="text-4xl font-extrabold text-secondary-900 dark:text-white sm:text-5xl">
            🏆 <span className="gradient-text">{t('leaderboard.title')}</span>
          </h1>
          <p className="mx-auto mt-4 max-w-md text-lg text-secondary-500 dark:text-slate-400">
            {t('leaderboard.subtitle')}
          </p>
        </motion.div>

        {/* Role tabs */}
        <div className="mt-10 flex justify-center gap-2 flex-wrap">
          {ROLE_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => { setActiveRole(t.key); setPage(1); }}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all ${
                activeRole === t.key
                  ? 'bg-primary text-white shadow-glow'
                  : 'border border-secondary-200 bg-white/60 text-secondary-600 hover:border-primary hover:text-primary dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
              }`}
            >
              <t.icon size={16} /> {t.label}
            </button>
          ))}
        </div>

        {/* Period filter */}
        <div className="mt-4 flex justify-center gap-2">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => { setActivePeriod(p.key); setPage(1); }}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
                activePeriod === p.key
                  ? 'bg-primary/15 text-primary dark:text-accent-300'
                  : 'text-secondary-500 hover:text-primary dark:text-slate-400'
              }`}
            >
              {p.label}
            </button>
          ))}
          <button onClick={load} className="ml-2 rounded-lg p-1.5 text-secondary-400 hover:text-primary" title={t('leaderboard.refresh')}>
            <RefreshCw size={14} />
          </button>
        </div>

        {/* Top-3 bar chart */}
        <AnimatePresence mode="wait">
          {!loading && top3.length > 0 && (
            <motion.div
              key={activeRole + activePeriod + 'chart'}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="glass-card mt-8 p-6"
            >
              <p className="mb-4 text-xs font-bold uppercase tracking-widest text-secondary-400">{t('leaderboard.top3', { metric: tab?.metricLabel })}</p>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={chartData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ background: '#1e1b4b', border: 'none', borderRadius: 8, color: '#fff', fontSize: 12 }}
                    cursor={{ fill: 'rgba(134,59,255,0.08)' }}
                  />
                  <Bar dataKey="score" radius={[6, 6, 0, 0]}>
                    {chartData.map((_, i) => <Cell key={i} fill={barColors[i] || '#863bff'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Leaderboard rows */}
        <div className="mt-6 space-y-3">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => <RowSkeleton key={i} />)
          ) : entries.length === 0 ? (
            <div className="glass-card py-16 text-center">
              <Trophy size={40} className="mx-auto mb-4 text-secondary-300" />
              <p className="font-semibold text-secondary-500 dark:text-slate-400">{t('leaderboard.noData')}</p>
              <p className="mt-1 text-sm text-secondary-400 dark:text-slate-500">{t('leaderboard.noDataHint')}</p>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeRole + activePeriod}
                initial="hidden"
                animate="visible"
                variants={{ visible: { transition: { staggerChildren: 0.04 } } }}
                className="space-y-3"
              >
                {entries.map((entry, idx) => {
                  const rank = rankOffset + idx + 1;
                  const isMe = entry._id?.toString() === userId;
                  return (
                    <motion.div
                      key={entry._id ?? idx}
                      variants={{ hidden: { opacity: 0, x: -16 }, visible: { opacity: 1, x: 0 } }}
                      className={`relative flex items-center gap-4 rounded-2xl border p-4 transition-all ${
                        rank <= 3
                          ? RANK_BG[rank]
                          : isMe
                          ? 'border-primary/40 bg-primary/5'
                          : 'border-secondary-100 bg-white/50 dark:border-white/10 dark:bg-white/[0.03]'
                      }`}
                    >
                      {/* Rank */}
                      <span className="w-8 shrink-0 text-center text-lg font-black text-secondary-400 dark:text-slate-500">
                        {rank <= 3 ? RANK_MEDALS[rank] : `#${rank}`}
                      </span>

                      {/* Avatar */}
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-bold text-white shadow">
                        {initials(entry.name)}
                      </div>

                      {/* Name + metric */}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-secondary-900 dark:text-white">
                          {entry.name ?? t('leaderboard.anonymous')}
                          {isMe && <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">{t('leaderboard.you')}</span>}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-secondary-500 dark:text-slate-400">
                          <MetricLabel t={t} role={activeRole} entry={entry} />
                        </p>
                      </div>

                      {/* Score */}
                      <div className="shrink-0 text-right">
                        <p className="text-lg font-extrabold text-primary dark:text-accent-300">
                          {(entry.score ?? 0).toLocaleString()}
                        </p>
                        <p className="text-[10px] text-secondary-400 dark:text-slate-500">{t('leaderboard.points')}</p>
                      </div>

                      {/* Badge count */}
                      {(entry.badges ?? 0) > 0 && (
                        <div className="shrink-0 flex items-center gap-1 rounded-full bg-yellow-400/15 px-2 py-1 text-xs font-bold text-yellow-600 dark:text-yellow-400">
                          <Medal size={12} /> {entry.badges}
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          )}
        </div>

        {!loading && pagination && pagination.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 rounded-lg border border-secondary-200 px-3 py-1.5 text-xs font-semibold text-secondary-600 transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-slate-300"
            >
              <ChevronLeft size={14} /> {t('common.previous')}
            </button>
            <span className="text-xs font-medium text-secondary-500 dark:text-slate-400">
              {t('common.page')} {page} {t('common.of')} {pagination.totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              disabled={page >= pagination.totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-secondary-200 px-3 py-1.5 text-xs font-semibold text-secondary-600 transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-slate-300"
            >
              {t('common.next')} <ChevronRight size={14} />
            </button>
          </div>
        )}

        <p className="mt-8 text-center text-xs text-secondary-400 dark:text-slate-500">
          {t('leaderboard.liveUpdate')}
        </p>
      </main>

      <Footer />
    </PageTransition>
  );
}
