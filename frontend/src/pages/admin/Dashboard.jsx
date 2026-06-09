import { useEffect, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Users, Building2, HandHeart, Soup, Truck, Utensils, Recycle, Percent, ShieldCheck, Activity, TrendingUp, RefreshCw } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import StatCard from '../../components/dashboard/StatCard';
import { SkeletonStatGrid } from '../../components/common/SkeletonLoader';
import AIInsightsWidget from '../../components/admin/AIInsightsWidget';
import { fetchOverview, fetchAnalytics } from '../../store/slices/adminSlice';
import useSocket from '../../hooks/useSocket';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-[#0F172A] p-3 text-xs shadow-xl">
      <p className="mb-1 font-bold text-white">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color }}>{p.name}: {p.value?.toLocaleString()}</p>
      ))}
    </div>
  );
};

const ActivityItem = ({ event }) => {
  const icons = {
    donation_new: { icon: Soup, cls: 'text-primary bg-primary/10' },
    delivery_assigned: { icon: Truck, cls: 'text-success bg-success/10' },
    user_joined: { icon: Users, cls: 'text-accent bg-accent/10' },
  };
  const { icon: Icon, cls } = icons[event.type] || { icon: Activity, cls: 'text-secondary-400 bg-secondary-100 dark:bg-white/5' };
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-secondary-100 dark:border-white/5 last:border-0">
      <span className={`mt-0.5 grid h-7 w-7 flex-shrink-0 place-items-center rounded-lg ${cls}`}>
        <Icon size={13} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-secondary-800 dark:text-slate-100">{event.label}</p>
        {event.detail && <p className="truncate text-xs text-secondary-400 dark:text-slate-500">{event.detail}</p>}
      </div>
      <span className="flex-shrink-0 text-[10px] text-secondary-400 dark:text-slate-600">
        {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </span>
    </div>
  );
};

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

  useEffect(() => {
    if (!socket) return;

    const addEvent = (event) =>
      setActivity((prev) => [{ ...event, timestamp: new Date().toISOString() }, ...prev].slice(0, 20));

    socket.on('donation:new', (d) =>
      addEvent({ type: 'donation_new', label: 'New food donation posted', detail: d?.foodName || 'Unknown item' }));
    socket.on('delivery:assigned', (d) =>
      addEvent({ type: 'delivery_assigned', label: 'Delivery assigned to volunteer', detail: `ID: ${d?.deliveryId || '—'}` }));
    socket.on('volunteer:location_update', () =>
      addEvent({ type: 'delivery_assigned', label: 'Volunteer location updated', detail: 'GPS ping received' }));

    return () => {
      socket.off('donation:new');
      socket.off('delivery:assigned');
      socket.off('volunteer:location_update');
    };
  }, [socket]);

  const cards = overview
    ? [
        { label: 'Total Users', value: overview.totalUsers, icon: Users, tone: 'primary' },
        { label: 'Active NGOs', value: overview.activeNgos, icon: Building2, tone: 'accent' },
        { label: 'Active Volunteers', value: overview.activeVolunteers, icon: HandHeart, tone: 'success' },
        { label: 'Active Donations', value: overview.activeDonations, icon: Soup, tone: 'warning' },
        { label: 'Deliveries Today', value: overview.deliveriesToday, icon: Truck, tone: 'primary' },
        { label: 'Meals Saved', value: overview.mealsSaved, icon: Utensils, tone: 'accent' },
        { label: 'Waste Reduced', value: overview.wasteReducedKg, suffix: ' kg', icon: Recycle, tone: 'success' },
        { label: 'Success Rate', value: overview.successRate, suffix: '%', icon: Percent, tone: 'warning' },
      ]
    : [];

  const trendData = analytics?.donationTrends
    ? analytics.donationTrends.slice(-6).map((t) => ({
        name: `${MONTH_NAMES[t.month - 1]} '${String(t.year).slice(-2)}`,
        Donations: t.count || 0,
        Meals: Math.round((t.meals || 0) / 100),
      }))
    : [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card flex flex-col gap-4 overflow-hidden bg-hero-gradient px-6 py-7 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <ShieldCheck size={14} aria-hidden="true" /> Operations Overview
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">
            Welcome back, {user?.name?.split(' ')[0] || 'Admin'}. Here's the platform at a glance.
          </h1>
          <p className="mt-1 text-sm text-secondary-500 dark:text-slate-400">
            Live figures pulled directly from the database — refresh anytime.
          </p>
        </div>
        <button
          onClick={refresh}
          className="btn-secondary inline-flex flex-shrink-0 items-center gap-2 self-start text-sm"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </motion.div>

      {/* KPI Grid */}
      {overviewStatus === 'loading' && !overview ? (
        <SkeletonStatGrid count={8} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {cards.map((card) => (
            <StatCard key={card.label} {...card} />
          ))}
        </div>
      )}

      {/* Charts + Activity feed */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Donation Trend Chart */}
        <div className="glass-card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
                <TrendingUp size={12} /> Donation Trends
              </p>
              <h2 className="mt-1 text-base font-bold text-secondary-900 dark:text-white">
                Last 6 months — Donations & Meals
              </h2>
            </div>
          </div>
          {analyticsStatus === 'loading' && !analytics ? (
            <div className="flex h-48 items-center justify-center text-sm text-secondary-400">Loading chart…</div>
          ) : trendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={trendData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(226,55,68,0.06)' }} />
                <Bar dataKey="Donations" fill="#E23744" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Meals" fill="#06D6A0" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-48 items-center justify-center text-sm text-secondary-400">
              No trend data yet — donations will appear here as they come in.
            </div>
          )}
          {trendData.length > 0 && (
            <div className="mt-3 flex gap-4 text-xs text-secondary-500">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" />Donations</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-success" />Meals (÷100)</span>
            </div>
          )}
        </div>

        {/* Live Activity Feed */}
        <div className="glass-card flex flex-col p-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
              <Activity size={12} /> Live Activity
            </p>
            <span className="flex items-center gap-1 text-[10px] text-success">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" />
              Live
            </span>
          </div>

          <div className="flex-1 overflow-y-auto no-scrollbar" style={{ maxHeight: '16rem' }}>
            {activity.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-8 text-center text-sm text-secondary-400 dark:text-slate-600">
                <Activity size={24} className="opacity-30" />
                <p>Waiting for platform events…</p>
                <p className="text-xs">New donations, deliveries, and GPS pings will appear here in real time.</p>
              </div>
            ) : (
              activity.map((ev, i) => <ActivityItem key={i} event={ev} />)
            )}
          </div>
        </div>
      </div>

      {/* AI Insights + Operations links */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <AIInsightsWidget analytics={analytics} />
        </div>
        <div className="glass-card p-6">
          <h2 className="text-base font-bold text-secondary-900 dark:text-white">Operations Center</h2>
          <p className="mt-3 text-sm text-secondary-500 dark:text-slate-400">
            Use the sidebar to manage users, NGOs, and volunteers; monitor live donations and deliveries;
            track the fleet on the live map; review AI-driven analytics; export reports; audit every admin
            action; and watch system health — all from one place.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {[
              { label: 'Live Map', href: '/admin/map' },
              { label: 'Analytics', href: '/admin/analytics' },
              { label: 'Users', href: '/admin/users' },
              { label: 'Import Data', href: '/admin/import' },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="flex items-center justify-center rounded-xl border border-secondary-200/60 bg-white/40 py-2.5 text-sm font-semibold text-secondary-700 hover:border-primary/40 hover:bg-primary/5 hover:text-primary transition-colors dark:border-white/8 dark:bg-white/[0.02] dark:text-slate-300"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
