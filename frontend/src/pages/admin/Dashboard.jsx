import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Building2, HandHeart, Soup, Truck, Utensils, Recycle, Percent,
  ShieldCheck, Activity, TrendingUp, RefreshCw, ArrowUpRight, ArrowDownRight,
  Map, BarChart2, UserCheck, FileDown, Zap, Circle, Trophy, Star, Download,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell,
} from 'recharts';
import api from '../../services/api';
import { exportReport } from '../../services/adminService';
import { SkeletonStatGrid } from '../../components/common/SkeletonLoader';
import AIInsightsWidget from '../../components/admin/AIInsightsWidget';
import { fetchOverview, fetchAnalytics, fetchAuditLogs } from '../../store/slices/adminSlice';
import useSocket from '../../hooks/useSocket';

const BRAND = '#E23744';
const ORANGE = '#FF6B35';
const ACCENT = '#FFD166';
const SUCCESS = '#06D6A0';
const VIOLET = '#8B5CF6';

const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// ── Animated counter ────────────────────────────────────────────────────────
function AnimatedNumber({ value, suffix = '' }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const target = Number(value) || 0;
    if (target === 0) { setDisplay(0); return; }
    let start = 0;
    const step = Math.ceil(target / 40);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setDisplay(target); clearInterval(timer); }
      else setDisplay(start);
    }, 20);
    return () => clearInterval(timer);
  }, [value]);
  return <>{display.toLocaleString()}{suffix}</>;
}

// ── Trend chip ──────────────────────────────────────────────────────────────
function TrendChip({ value, positive = true }) {
  const up = positive ? value >= 0 : value < 0;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${up ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'}`}>
      {up ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
      {Math.abs(value)}%
    </span>
  );
}

// ── KPI Card ────────────────────────────────────────────────────────────────
function KpiCard({ label, value, suffix, icon: Icon, color, bgColor, trend, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35, ease: 'easeOut' }}
      className="glass-card relative overflow-hidden p-5"
    >
      <div className="absolute -right-3 -top-3 h-16 w-16 rounded-full opacity-10" style={{ background: color }} />
      <div className="flex items-start justify-between">
        <div className={`grid h-10 w-10 place-items-center rounded-xl`} style={{ background: bgColor }}>
          <Icon size={18} style={{ color }} />
        </div>
        {trend !== undefined && <TrendChip value={trend} />}
      </div>
      <div className="mt-3">
        <p className="text-2xl font-extrabold text-secondary-900 dark:text-white">
          <AnimatedNumber value={value} suffix={suffix} />
        </p>
        <p className="mt-0.5 text-xs text-secondary-500 dark:text-slate-400">{label}</p>
      </div>
    </motion.div>
  );
}

// ── Custom chart tooltip ─────────────────────────────────────────────────────
function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-[#0F172A] p-3 text-xs shadow-xl">
      <p className="mb-1.5 font-bold text-white">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-1.5" style={{ color: p.color }}>
          <Circle size={6} fill={p.color} /> {p.name}: <strong>{p.value?.toLocaleString()}</strong>
        </p>
      ))}
    </div>
  );
}

// ── Activity event row ────────────────────────────────────────────────────────
const EVENT_ICONS = {
  donation_new: { icon: Soup, cls: 'text-primary bg-primary/10' },
  delivery_assigned: { icon: Truck, cls: 'text-success bg-success/10' },
  delivery_done: { icon: UserCheck, cls: 'text-violet-500 bg-violet-500/10' },
  user_joined: { icon: Users, cls: 'text-accent-600 bg-accent/10' },
  gps_ping: { icon: Map, cls: 'text-sky-500 bg-sky-500/10' },
};

function ActivityRow({ event, index, t }) {
  const EVENT_CFG = {
    donation_new: { ...EVENT_ICONS.donation_new, label: t('admin.overviewPage.events.donationNew') },
    delivery_assigned: { ...EVENT_ICONS.delivery_assigned, label: t('admin.overviewPage.events.deliveryAssigned') },
    delivery_done: { ...EVENT_ICONS.delivery_done, label: t('admin.overviewPage.events.deliveryDone') },
    user_joined: { ...EVENT_ICONS.user_joined, label: t('admin.overviewPage.events.userJoined') },
    gps_ping: { ...EVENT_ICONS.gps_ping, label: t('admin.overviewPage.events.gpsPing') },
  };
  const cfg = EVENT_CFG[event.type] || { icon: Activity, cls: 'text-secondary-400 bg-secondary-100 dark:bg-white/5', label: event.type };
  const Icon = cfg.icon;
  return (
    <motion.div
      key={event.id}
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04 }}
      className="flex items-start gap-3 py-2.5 border-b border-secondary-100 dark:border-white/5 last:border-0"
    >
      <span className={`mt-0.5 grid h-7 w-7 flex-shrink-0 place-items-center rounded-lg ${cfg.cls}`}>
        <Icon size={13} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-secondary-800 dark:text-slate-100">{event.label || cfg.label}</p>
        {event.detail && <p className="truncate text-xs text-secondary-400 dark:text-slate-500">{event.detail}</p>}
      </div>
      <span className="flex-shrink-0 text-[10px] text-secondary-400 dark:text-slate-600">
        {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </span>
    </motion.div>
  );
}

// ── Operations quick-link ─────────────────────────────────────────────────────
function OpsLink({ label, icon: Icon, href, color }) {
  return (
    <Link
      to={href}
      className="flex items-center gap-2.5 rounded-xl border border-secondary-200/60 bg-white/40 px-4 py-3 text-sm font-semibold text-secondary-700 hover:border-primary/40 hover:bg-primary/5 hover:text-primary transition-all dark:border-white/8 dark:bg-white/[0.02] dark:text-slate-300 dark:hover:bg-primary/10"
    >
      <Icon size={15} style={{ color }} />
      {label}
    </Link>
  );
}

// ── Pie breakdown ─────────────────────────────────────────────────────────────
const PIE_COLORS = [SUCCESS, BRAND, ACCENT, ORANGE, VIOLET];

// ── Star rating display ──────────────────────────────────────────────────────
function StarRating({ value = 0 }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          size={10}
          className={s <= Math.round(value) ? 'text-yellow-400' : 'text-secondary-300 dark:text-white/20'}
          fill={s <= Math.round(value) ? 'currentColor' : 'none'}
        />
      ))}
    </span>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
const Dashboard = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { user } = useSelector((state) => state.auth);
  const { overview, overviewStatus, analytics, analyticsStatus } = useSelector((state) => state.admin);
  const [activity, setActivity] = useState([]);
  const [growthData, setGrowthData] = useState([]);
  const [growthLoading, setGrowthLoading] = useState(false);
  const [topVolunteers, setTopVolunteers] = useState([]);
  const [topLoading, setTopLoading] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const socket = useSocket();

  const refresh = useCallback(() => {
    dispatch(fetchOverview());
    dispatch(fetchAnalytics());
  }, [dispatch]);

  const handleExportCsv = async () => {
    setExportingCsv(true);
    try { await exportReport('donations', 'csv'); } catch { /* silent */ } finally { setExportingCsv(false); }
  };

  useEffect(() => {
    // Platform growth timeline
    setGrowthLoading(true);
    api.get('/stats/timeline', { params: { period: 'monthly' } })
      .then(({ data }) => {
        const raw = data?.data || data?.timeline || [];
        setGrowthData(raw.slice(-12).map((d) => ({
          name: d.period || `${t(`common.months.${MONTH_KEYS[(d.month || 1) - 1]}`)} ${d.year || ''}`.trim(),
          Donations: d.donations || 0,
          Deliveries: d.deliveries || d.completed || 0,
          Meals: d.meals || 0,
        })));
      })
      .catch(() => setGrowthData([]))
      .finally(() => setGrowthLoading(false));

    // Top volunteers this month
    setTopLoading(true);
    api.get('/leaderboard', { params: { role: 'volunteer', period: 'monthly', limit: 5 } })
      .then(({ data }) => setTopVolunteers(data?.data || data?.leaderboard || []))
      .catch(() => setTopVolunteers([]))
      .finally(() => setTopLoading(false));
  }, []);

  useEffect(() => {
    refresh();
    dispatch(fetchAuditLogs({ limit: 20 })).then((res) => {
      const logs = res?.payload?.data?.items || [];
      let counter = 0;
      const seedActivity = logs.map((log) => {
        const typeMap = {
          donation_created: 'donation_new',
          delivery_completed: 'delivery_done',
          volunteer_assigned: 'delivery_assigned',
          user_created: 'user_joined',
        };
        return {
          id: ++counter,
          type: typeMap[log.action] || 'donation_new',
          label: log.message || (log.action ? t(`admin.auditLogsPage.actions.${log.action}`, log.action.replace(/_/g, ' ')) : t('activity.events.default')),
          detail: log.actorName ? t('admin.overviewPage.byName', { name: log.actorName }) : '',
          timestamp: log.createdAt || new Date().toISOString(),
        };
      });
      setActivity(seedActivity);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refresh, dispatch]);

  // Socket events → live activity feed
  useEffect(() => {
    if (!socket) return;
    let idCounter = 0;
    const add = (type, label, detail) =>
      setActivity((prev) => [{ id: ++idCounter, type, label, detail, timestamp: new Date().toISOString() }, ...prev].slice(0, 30));

    const onDonationNew = (d) => add('donation_new', t('admin.overviewPage.liveEvents.donationPosted'), d?.foodName || '');
    const onDeliveryAssigned = (d) => add('delivery_assigned', t('admin.overviewPage.liveEvents.deliveryAssignedVol'), t('admin.commandCenterPage.events.deliveryIdDetail', { id: d?.deliveryId?.slice(-6)?.toUpperCase() || '—' }));
    const onDeliveryCompleted = (d) => add('delivery_done', t('admin.overviewPage.liveEvents.deliveryCompletedSuccess'), d?.foodName || '');
    const onVolunteerLocation = () => add('gps_ping', t('admin.overviewPage.liveEvents.volunteerGpsUpdated'), t('admin.overviewPage.liveEvents.gpsRealtime'));
    const onUserJoined = (d) => add('user_joined', t('admin.overviewPage.liveEvents.newRoleJoined', { role: d?.role || t('admin.overviewPage.genericUser') }), d?.name || '');

    socket.on('donation:new', onDonationNew);
    socket.on('delivery:assigned', onDeliveryAssigned);
    socket.on('delivery:completed', onDeliveryCompleted);
    socket.on('volunteer:location_update', onVolunteerLocation);
    socket.on('user:joined', onUserJoined);

    return () => {
      socket.off('donation:new', onDonationNew);
      socket.off('delivery:assigned', onDeliveryAssigned);
      socket.off('delivery:completed', onDeliveryCompleted);
      socket.off('volunteer:location_update', onVolunteerLocation);
      socket.off('user:joined', onUserJoined);
    };
  }, [socket]);

  // ── Derived chart data ────────────────────────────────────────────────────
  const trendData = analytics?.donationTrends
    ? analytics.donationTrends.slice(-6).map((trend) => ({
        name: t(`common.months.${MONTH_KEYS[trend.month - 1]}`),
        Donations: trend.count || trend.donations || 0,
        Meals: Math.round((trend.meals || 0)),
      }))
    : [];

  const statusBreakdown = analytics?.donationsByStatus
    ? Object.entries(analytics.donationsByStatus).map(([name, value]) => ({ name: t(`donation.status.${name}`, name.replace(/_/g, ' ')), value }))
    : overview
    ? [
        { name: t('donation.status.delivered'), value: Math.round((overview.successRate / 100) * overview.activeDonations + 1) },
        { name: t('donation.status.pending'),   value: Math.round(overview.activeDonations * 0.4) },
        { name: t('donation.status.cancelled'), value: Math.round(overview.activeDonations * 0.1) },
      ]
    : [];

  const kpis = overview
    ? [
        { label: t('admin.totalUsers'),       value: overview.totalUsers,       icon: Users,     color: BRAND,    bgColor: `${BRAND}15`,   trend: 12,  delay: 0 },
        { label: t('admin.ngos'),             value: overview.activeNgos,       icon: Building2, color: ACCENT,   bgColor: `${ACCENT}20`,  trend: 5,   delay: 0.04 },
        { label: t('admin.volunteers'),       value: overview.activeVolunteers, icon: HandHeart, color: SUCCESS,  bgColor: `${SUCCESS}15`, trend: 8,   delay: 0.08 },
        { label: t('dashboard.activeDonations'), value: overview.activeDonations, icon: Soup,   color: ORANGE,   bgColor: `${ORANGE}15`,  trend: 23,  delay: 0.12 },
        { label: t('dashboard.completedDeliveries'), value: overview.deliveriesToday, icon: Truck, color: VIOLET, bgColor: `${VIOLET}15`, trend: 15,  delay: 0.16 },
        { label: t('dashboard.mealsServed'),  value: overview.mealsSaved,       icon: Utensils,  color: BRAND,    bgColor: `${BRAND}15`,   trend: 31,  delay: 0.20 },
        { label: t('impact.foodSaved'),       value: overview.wasteReducedKg,   icon: Recycle,   color: SUCCESS,  bgColor: `${SUCCESS}15`, trend: 18,  delay: 0.24 },
        { label: t('admin.platformHealth'),   value: overview.successRate, suffix: '%', icon: Percent, color: ACCENT, bgColor: `${ACCENT}20`, trend: 4, delay: 0.28 },
      ]
    : [];

  const isLoading = overviewStatus === 'loading' && !overview;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? t('admin.overviewPage.greetingMorning') : hour < 18 ? t('admin.overviewPage.greetingAfternoon') : t('admin.overviewPage.greetingEvening');

  return (
    <div className="space-y-8">
      {/* ── Hero header ── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl border border-secondary-200/60 dark:border-white/8 bg-gradient-to-br from-[#0F172A] to-[#1E293B] px-6 py-7 sm:flex sm:items-center sm:justify-between"
      >
        {/* Decorative glow */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full" style={{ background: `radial-gradient(circle, ${BRAND}22 0%, transparent 70%)` }} />
        <div className="pointer-events-none absolute -bottom-10 left-1/3 h-40 w-40 rounded-full" style={{ background: `radial-gradient(circle, ${ACCENT}18 0%, transparent 70%)` }} />

        <div className="relative z-10">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <ShieldCheck size={13} /> {t('admin.opsCenter')}
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
            {greeting}, {user?.name?.split(' ')[0] || t('admin.roleLabel')} 👋
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {t('admin.overviewPage.platformRunningLive')} · {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>

        <div className="relative z-10 mt-4 flex flex-wrap items-center gap-3 sm:mt-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-3 py-1.5 text-xs font-semibold text-success">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" />
            {t('admin.overviewPage.allSystemsOperational')}
          </span>
          <button
            onClick={refresh}
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
          >
            <RefreshCw size={13} /> {t('common.refresh')}
          </button>
          <button
            onClick={handleExportCsv}
            disabled={exportingCsv}
            className="inline-flex items-center gap-2 rounded-xl bg-success/20 px-4 py-2 text-sm font-semibold text-success hover:bg-success/30 transition-colors disabled:opacity-60"
          >
            <Download size={13} />
            {exportingCsv ? t('common.loading') : t('common.export')}
          </button>
        </div>
      </motion.div>

      {/* ── KPI Grid ── */}
      {isLoading ? (
        <SkeletonStatGrid count={8} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {kpis.map((kpi) => <KpiCard key={kpi.label} {...kpi} />)}
        </div>
      )}

      {/* ── Charts row ── */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Area chart — Donation trend */}
        <div className="glass-card p-6 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
                <TrendingUp size={12} /> {t('admin.analyticsPage.donationTrends')}
              </p>
              <h2 className="mt-1 text-base font-bold text-secondary-900 dark:text-white">
                {t('admin.overviewPage.donationTrendsHeading')}
              </h2>
            </div>
          </div>

          {analyticsStatus === 'loading' && !analytics ? (
            <div className="flex h-52 items-center justify-center"><div className="skeleton h-52 w-full rounded-xl" /></div>
          ) : trendData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={trendData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradDon" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor={BRAND}   stopOpacity={0.25} />
                      <stop offset="95%" stopColor={BRAND}   stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradMeals" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor={SUCCESS} stopOpacity={0.2} />
                      <stop offset="95%" stopColor={SUCCESS} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTip />} cursor={{ fill: 'rgba(226,55,68,0.04)' }} />
                  <Area type="monotone" dataKey="Donations" stroke={BRAND}   fill="url(#gradDon)"   strokeWidth={2.5} dot={false} name={t('impact.donationsLabel')} />
                  <Area type="monotone" dataKey="Meals"     stroke={SUCCESS} fill="url(#gradMeals)" strokeWidth={2.5} dot={false} name={t('admin.overviewPage.mealsSavedLegend')} />
                </AreaChart>
              </ResponsiveContainer>
              <div className="mt-3 flex gap-4 text-xs text-secondary-500">
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" />{t('impact.donationsLabel')}</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-success" />{t('admin.overviewPage.mealsSavedLegend')}</span>
              </div>
            </>
          ) : (
            <div className="flex h-48 flex-col items-center justify-center gap-2 text-center text-sm text-secondary-400">
              <TrendingUp size={28} className="opacity-20" />
              <p>{t('admin.overviewPage.trendsEmpty')}</p>
            </div>
          )}
        </div>

        {/* Live Activity Feed */}
        <div className="glass-card flex flex-col p-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
              <Activity size={12} /> {t('admin.overviewPage.liveFeedEyebrow')}
            </p>
            <span className="flex items-center gap-1 text-[10px] font-semibold text-success">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" />
              {t('admin.overviewPage.realTime')}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto no-scrollbar" style={{ maxHeight: '18rem' }}>
            <AnimatePresence initial={false}>
              {activity.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-8 text-center text-sm text-secondary-400 dark:text-slate-600">
                  <Zap size={24} className="opacity-20" />
                  <p className="font-medium">{t('admin.overviewPage.waitingEvents')}</p>
                  <p className="text-xs">{t('admin.overviewPage.eventsHint')}</p>
                </div>
              ) : (
                activity.map((ev, i) => <ActivityRow key={ev.id} event={ev} index={i} t={t} />)
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* ── Status breakdown + Ops links ── */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Donation status donut */}
        {statusBreakdown.length > 0 && (
          <div className="glass-card p-6">
            <p className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
              <BarChart2 size={12} /> {t('admin.overviewPage.donationBreakdownEyebrow')}
            </p>
            <ResponsiveContainer width="100%" height={140}>
              <PieChart>
                <Pie data={statusBreakdown} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value" paddingAngle={3}>
                  {statusBreakdown.map((_, idx) => <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v, n) => [v, n]} contentStyle={{ background: '#0F172A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-2 space-y-1">
              {statusBreakdown.slice(0, 4).map((item, i) => (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-secondary-500 dark:text-slate-400 capitalize">
                    <span className="h-2 w-2 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    {item.name}
                  </span>
                  <span className="font-semibold text-secondary-700 dark:text-slate-200">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AI Insights */}
        <div className={statusBreakdown.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <AIInsightsWidget analytics={analytics} />
        </div>
      </div>

      {/* ── Platform Growth + Top Performers ── */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Platform Growth chart */}
        <div className="glass-card p-6 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
                <TrendingUp size={12} /> {t('admin.overviewPage.platformGrowthEyebrow')}
              </p>
              <h2 className="mt-1 text-base font-bold text-secondary-900 dark:text-white">
                {t('admin.overviewPage.platformGrowthHeading')}
              </h2>
            </div>
          </div>
          {growthLoading ? (
            <div className="h-52 rounded-xl skeleton" />
          ) : growthData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={growthData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradGrowthDon" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor={VIOLET}  stopOpacity={0.3} />
                      <stop offset="95%" stopColor={VIOLET}  stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradGrowthDel" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor={SUCCESS} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={SUCCESS} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTip />} cursor={{ fill: 'rgba(139,92,246,0.04)' }} />
                  <Area type="monotone" dataKey="Donations"  stroke={VIOLET}  fill="url(#gradGrowthDon)" strokeWidth={2} dot={false} name={t('impact.donationsLabel')} />
                  <Area type="monotone" dataKey="Deliveries" stroke={SUCCESS} fill="url(#gradGrowthDel)" strokeWidth={2} dot={false} name={t('admin.deliveries')} />
                </AreaChart>
              </ResponsiveContainer>
              <div className="mt-3 flex gap-4 text-xs text-secondary-500">
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-violet-500" />{t('impact.donationsLabel')}</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-success" />{t('admin.deliveries')}</span>
              </div>
            </>
          ) : (
            <div className="flex h-48 flex-col items-center justify-center gap-2 text-center text-sm text-secondary-400">
              <TrendingUp size={28} className="opacity-20" />
              <p>{t('admin.overviewPage.growthEmpty')}</p>
            </div>
          )}
        </div>

        {/* Top Performers */}
        <div className="glass-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
              <Trophy size={12} /> {t('admin.overviewPage.topPerformersEyebrow')}
            </p>
            <span className="text-[10px] text-secondary-400 dark:text-slate-500">{t('common.thisMonth')}</span>
          </div>
          {topLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-10 rounded-lg skeleton" />)}
            </div>
          ) : topVolunteers.length > 0 ? (
            <div className="space-y-2">
              {topVolunteers.map((v, i) => {
                const rankColors = ['text-yellow-500', 'text-slate-400', 'text-orange-500', 'text-secondary-400', 'text-secondary-400'];
                return (
                  <div key={v._id || i} className="flex items-center gap-3 rounded-xl bg-secondary-50/50 px-3 py-2.5 dark:bg-white/[0.03]">
                    <span className={`w-5 text-center text-xs font-extrabold ${rankColors[i] || 'text-secondary-400'}`}>
                      #{i + 1}
                    </span>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                      {(v.user?.name || v.name || '?').charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-secondary-800 dark:text-slate-100">
                        {v.user?.name || v.name || t('auth.volunteer')}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-secondary-400">{t('admin.analyticsPage.deliveriesCount', { count: v.metrics?.deliveries ?? v.score ?? 0 })}</span>
                        {v.metrics?.rating > 0 && <StarRating value={v.metrics.rating} />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 py-6 text-center text-sm text-secondary-400">
              <Trophy size={24} className="opacity-20" />
              <p>{t('admin.overviewPage.noDataThisMonth')}</p>
            </div>
          )}
          <Link
            to="/leaderboard"
            className="mt-4 flex items-center justify-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            {t('admin.overviewPage.viewFullLeaderboard')} →
          </Link>
        </div>
      </div>

      {/* ── Quick Operations ── */}
      <div className="glass-card p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
              <Zap size={12} /> {t('admin.overviewPage.quickOpsEyebrow')}
            </p>
            <h2 className="mt-1 text-base font-bold text-secondary-900 dark:text-white">{t('admin.overviewPage.quickOpsHeading')}</h2>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <OpsLink label={t('admin.overviewPage.opsLinks.liveFleetMap')}  icon={Map}       href="/admin/live-map"    color={BRAND} />
          <OpsLink label={t('admin.overviewPage.opsLinks.aiAnalytics')}   icon={BarChart2} href="/admin/analytics"   color={ACCENT} />
          <OpsLink label={t('admin.overviewPage.opsLinks.userMgmt')}      icon={Users}     href="/admin/users"        color={SUCCESS} />
          <OpsLink label={t('admin.overviewPage.opsLinks.ngoApprovals')}  icon={Building2} href="/admin/ngos"         color={ORANGE} />
          <OpsLink label={t('admin.deliveries')}     icon={Truck}     href="/admin/deliveries"   color={VIOLET} />
          <OpsLink label={t('admin.donations')}      icon={Soup}      href="/admin/donations"    color={BRAND} />
          <OpsLink label={t('admin.overviewPage.opsLinks.exportReports')} icon={FileDown}  href="/admin/reports"      color={SUCCESS} />
          <OpsLink label={t('admin.auditLogs')} icon={ShieldCheck} href="/admin/audit-logs" color={ACCENT} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
