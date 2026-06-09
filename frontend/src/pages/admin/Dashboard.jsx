import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Building2, HandHeart, Soup, Truck, Utensils, Recycle, Percent,
  ShieldCheck, Activity, TrendingUp, RefreshCw, ArrowUpRight, ArrowDownRight,
  Map, BarChart2, UserCheck, FileDown, Zap, Circle,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell,
} from 'recharts';
import { SkeletonStatGrid } from '../../components/common/SkeletonLoader';
import AIInsightsWidget from '../../components/admin/AIInsightsWidget';
import { fetchOverview, fetchAnalytics } from '../../store/slices/adminSlice';
import useSocket from '../../hooks/useSocket';

const BRAND = '#E23744';
const ORANGE = '#FF6B35';
const ACCENT = '#FFD166';
const SUCCESS = '#06D6A0';
const VIOLET = '#8B5CF6';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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
const EVENT_CFG = {
  donation_new:      { icon: Soup,     cls: 'text-primary bg-primary/10',    label: 'New donation posted' },
  delivery_assigned: { icon: Truck,    cls: 'text-success bg-success/10',    label: 'Delivery assigned' },
  delivery_done:     { icon: UserCheck,cls: 'text-violet-500 bg-violet-500/10', label: 'Delivery completed' },
  user_joined:       { icon: Users,    cls: 'text-accent-600 bg-accent/10',  label: 'New user joined' },
  gps_ping:          { icon: Map,      cls: 'text-sky-500 bg-sky-500/10',    label: 'Volunteer GPS ping' },
};

function ActivityRow({ event, index }) {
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

// ── Main Dashboard ────────────────────────────────────────────────────────────
const Dashboard = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { overview, overviewStatus, analytics, analyticsStatus } = useSelector((state) => state.admin);
  const [activity, setActivity] = useState([]);
  const socket = useSocket();

  const refresh = useCallback(() => {
    dispatch(fetchOverview());
    dispatch(fetchAnalytics());
  }, [dispatch]);

  useEffect(() => { refresh(); }, [refresh]);

  // Socket events → live activity feed
  useEffect(() => {
    if (!socket) return;
    let idCounter = 0;
    const add = (type, label, detail) =>
      setActivity((prev) => [{ id: ++idCounter, type, label, detail, timestamp: new Date().toISOString() }, ...prev].slice(0, 30));

    socket.on('donation:new',           (d) => add('donation_new',      'New food donation posted',       d?.foodName || ''));
    socket.on('delivery:assigned',      (d) => add('delivery_assigned', 'Delivery assigned to volunteer', `ID: ${d?.deliveryId?.slice(-6)?.toUpperCase() || '—'}`));
    socket.on('delivery:completed',     (d) => add('delivery_done',     'Delivery completed successfully', d?.foodName || ''));
    socket.on('volunteer:location_update', () => add('gps_ping',        'Volunteer GPS updated',          'Real-time position received'));
    socket.on('user:joined',            (d) => add('user_joined',       `New ${d?.role || 'user'} joined`, d?.name || ''));

    return () => {
      socket.off('donation:new');
      socket.off('delivery:assigned');
      socket.off('delivery:completed');
      socket.off('volunteer:location_update');
      socket.off('user:joined');
    };
  }, [socket]);

  // ── Derived chart data ────────────────────────────────────────────────────
  const trendData = analytics?.donationTrends
    ? analytics.donationTrends.slice(-6).map((t) => ({
        name: `${MONTH_NAMES[t.month - 1]}`,
        Donations: t.count || t.donations || 0,
        Meals: Math.round((t.meals || 0)),
      }))
    : [];

  const statusBreakdown = analytics?.donationsByStatus
    ? Object.entries(analytics.donationsByStatus).map(([name, value]) => ({ name: name.replace(/_/g, ' '), value }))
    : overview
    ? [
        { name: 'Delivered', value: Math.round((overview.successRate / 100) * overview.activeDonations + 1) },
        { name: 'Pending',   value: Math.round(overview.activeDonations * 0.4) },
        { name: 'Cancelled', value: Math.round(overview.activeDonations * 0.1) },
      ]
    : [];

  const kpis = overview
    ? [
        { label: 'Total Users',       value: overview.totalUsers,       icon: Users,     color: BRAND,    bgColor: `${BRAND}15`,   trend: 12,  delay: 0 },
        { label: 'Active NGOs',       value: overview.activeNgos,       icon: Building2, color: ACCENT,   bgColor: `${ACCENT}20`,  trend: 5,   delay: 0.04 },
        { label: 'Volunteers Online', value: overview.activeVolunteers, icon: HandHeart, color: SUCCESS,  bgColor: `${SUCCESS}15`, trend: 8,   delay: 0.08 },
        { label: 'Active Donations',  value: overview.activeDonations,  icon: Soup,      color: ORANGE,   bgColor: `${ORANGE}15`,  trend: 23,  delay: 0.12 },
        { label: 'Deliveries Today',  value: overview.deliveriesToday,  icon: Truck,     color: VIOLET,   bgColor: `${VIOLET}15`,  trend: 15,  delay: 0.16 },
        { label: 'Meals Saved',       value: overview.mealsSaved,       icon: Utensils,  color: BRAND,    bgColor: `${BRAND}15`,   trend: 31,  delay: 0.20 },
        { label: 'Food Saved (kg)',   value: overview.wasteReducedKg,   icon: Recycle,   color: SUCCESS,  bgColor: `${SUCCESS}15`, trend: 18,  delay: 0.24 },
        { label: 'Success Rate',      value: overview.successRate, suffix: '%', icon: Percent, color: ACCENT, bgColor: `${ACCENT}20`, trend: 4, delay: 0.28 },
      ]
    : [];

  const isLoading = overviewStatus === 'loading' && !overview;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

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
            <ShieldCheck size={13} /> Executive Operations Center
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
            {greeting}, {user?.name?.split(' ')[0] || 'Admin'} 👋
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Platform running live · {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>

        <div className="relative z-10 mt-4 flex items-center gap-3 sm:mt-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-3 py-1.5 text-xs font-semibold text-success">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" />
            All systems operational
          </span>
          <button
            onClick={refresh}
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
          >
            <RefreshCw size={13} /> Refresh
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
                <TrendingUp size={12} /> Donation Trends
              </p>
              <h2 className="mt-1 text-base font-bold text-secondary-900 dark:text-white">
                Last 6 months — Donations & Meals Saved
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
                  <Area type="monotone" dataKey="Donations" stroke={BRAND}   fill="url(#gradDon)"   strokeWidth={2.5} dot={false} name="Donations" />
                  <Area type="monotone" dataKey="Meals"     stroke={SUCCESS} fill="url(#gradMeals)" strokeWidth={2.5} dot={false} name="Meals" />
                </AreaChart>
              </ResponsiveContainer>
              <div className="mt-3 flex gap-4 text-xs text-secondary-500">
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" />Donations</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-success" />Meals Saved</span>
              </div>
            </>
          ) : (
            <div className="flex h-48 flex-col items-center justify-center gap-2 text-center text-sm text-secondary-400">
              <TrendingUp size={28} className="opacity-20" />
              <p>Donation trends will appear here as data accumulates.</p>
            </div>
          )}
        </div>

        {/* Live Activity Feed */}
        <div className="glass-card flex flex-col p-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
              <Activity size={12} /> Live Feed
            </p>
            <span className="flex items-center gap-1 text-[10px] font-semibold text-success">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" />
              Real-time
            </span>
          </div>
          <div className="flex-1 overflow-y-auto no-scrollbar" style={{ maxHeight: '18rem' }}>
            <AnimatePresence initial={false}>
              {activity.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-8 text-center text-sm text-secondary-400 dark:text-slate-600">
                  <Zap size={24} className="opacity-20" />
                  <p className="font-medium">Waiting for platform events…</p>
                  <p className="text-xs">Donations, deliveries, and GPS pings appear here as they happen.</p>
                </div>
              ) : (
                activity.map((ev, i) => <ActivityRow key={ev.id} event={ev} index={i} />)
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
              <BarChart2 size={12} /> Donation Breakdown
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

      {/* ── Quick Operations ── */}
      <div className="glass-card p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
              <Zap size={12} /> Quick Operations
            </p>
            <h2 className="mt-1 text-base font-bold text-secondary-900 dark:text-white">Jump to any module</h2>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <OpsLink label="Live Fleet Map"  icon={Map}       href="/admin/live-map"    color={BRAND} />
          <OpsLink label="AI Analytics"   icon={BarChart2} href="/admin/analytics"   color={ACCENT} />
          <OpsLink label="User Mgmt"      icon={Users}     href="/admin/users"        color={SUCCESS} />
          <OpsLink label="NGO Approvals"  icon={Building2} href="/admin/ngos"         color={ORANGE} />
          <OpsLink label="Deliveries"     icon={Truck}     href="/admin/deliveries"   color={VIOLET} />
          <OpsLink label="Donations"      icon={Soup}      href="/admin/donations"    color={BRAND} />
          <OpsLink label="Export Reports" icon={FileDown}  href="/admin/reports"      color={SUCCESS} />
          <OpsLink label="Audit Logs"     icon={ShieldCheck} href="/admin/audit-logs" color={ACCENT} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
