import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { BarChart3, CheckCircle2, TrendingUp, Star, Award } from 'lucide-react';
import StatCard from '../../components/dashboard/StatCard';
import { SkeletonStatGrid } from '../../components/common/SkeletonLoader';
import { fetchVolunteerAnalytics } from '../../store/slices/volunteerSlice';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthLabel = (m) => `${MONTH_LABELS[(m.month || 1) - 1]} ${String(m.year).slice(2)}`;
const PALETTE = ['#16a34a', '#94a3b8'];

const ChartShell = ({ title, children, empty }) => (
  <div className="glass-card space-y-4 p-6">
    <h2 className="text-base font-bold text-secondary-900 dark:text-white">{title}</h2>
    {empty ? (
      <div className="grid h-64 place-items-center rounded-xl border border-dashed border-secondary-200 text-sm text-secondary-400 dark:border-white/10 dark:text-slate-500">
        Not enough data yet
      </div>
    ) : (
      <div className="h-64 w-full">{children}</div>
    )}
  </div>
);

/**
 * Recharts views over the volunteer's real delivery history — Deliveries
 * Completed and Distance Covered per month (both derived per-delivery via the
 * same haversine helper the backend uses elsewhere, no fabricated totals),
 * Success Rate (Delivered vs Cancelled), and the Rating Trend NGOs build up
 * for this volunteer over time.
 */
const Analytics = () => {
  const dispatch = useDispatch();
  const { analytics, analyticsStatus } = useSelector((state) => state.volunteer);

  useEffect(() => {
    dispatch(fetchVolunteerAnalytics());
  }, [dispatch]);

  const isLoading = analyticsStatus === 'loading' && !analytics;

  const monthly = (analytics?.monthlyDeliveries || []).map((m) => ({
    name: monthLabel(m),
    deliveries: m.deliveriesCompleted,
    distanceKm: m.distanceCoveredKm,
  }));

  const ratingTrend = (analytics?.ratingTrend || []).map((r, i) => ({
    name: `#${i + 1}`,
    date: new Date(r.ratedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    score: r.score,
  }));

  const successData = analytics
    ? [
        { name: 'Delivered', value: analytics.deliveredCount },
        { name: 'Cancelled', value: analytics.cancelledCount },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <div className="space-y-8">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <BarChart3 size={14} aria-hidden="true" /> Analytics
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Your impact over time</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          Real numbers from your completed deliveries — distance covered, success rate, and how NGOs have rated you.
        </p>
      </div>

      {isLoading ? (
        <SkeletonStatGrid count={4} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Deliveries Completed" value={analytics?.deliveredCount ?? 0} icon={CheckCircle2} tone="success" />
          <StatCard label="Success Rate" value={analytics?.successRate ?? 0} suffix="%" icon={TrendingUp} tone="accent" />
          <StatCard label="Average Rating" value={analytics?.averageRating ?? 0} suffix="/5" icon={Star} tone="warning" />
          <StatCard label="Total Reviews" value={analytics?.totalReviews ?? 0} icon={Award} tone="primary" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartShell title="Deliveries completed (last 6 months)" empty={!isLoading && monthly.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthly} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="volDeliveriesGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16a34a" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="currentColor" className="text-secondary-400" />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="currentColor" className="text-secondary-400" />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid rgba(148,163,184,0.25)' }} />
              <Area type="monotone" dataKey="deliveries" name="Deliveries" stroke="#16a34a" fill="url(#volDeliveriesGradient)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartShell>

        <ChartShell title="Distance covered, km (last 6 months)" empty={!isLoading && monthly.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="currentColor" className="text-secondary-400" />
              <YAxis tick={{ fontSize: 12 }} stroke="currentColor" className="text-secondary-400" />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid rgba(148,163,184,0.25)' }} />
              <Bar dataKey="distanceKm" name="Distance (km)" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartShell>

        <ChartShell title="Success rate — delivered vs cancelled" empty={!isLoading && successData.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={successData} dataKey="value" nameKey="name" innerRadius={56} outerRadius={88} paddingAngle={3}>
                {successData.map((entry, i) => <Cell key={entry.name} fill={PALETTE[i % PALETTE.length]} />)}
              </Pie>
              <Legend />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid rgba(148,163,184,0.25)' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartShell>

        <ChartShell title="Rating trend (per delivery reviewed)" empty={!isLoading && ratingTrend.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={ratingTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="currentColor" className="text-secondary-400" />
              <YAxis domain={[0, 5]} allowDecimals={false} tick={{ fontSize: 12 }} stroke="currentColor" className="text-secondary-400" />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid rgba(148,163,184,0.25)' }} />
              <Line type="monotone" dataKey="score" name="Rating" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartShell>
      </div>
    </div>
  );
};

export default Analytics;
