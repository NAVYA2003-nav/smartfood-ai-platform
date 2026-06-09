import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ResponsiveContainer, AreaChart, Area, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell,
} from 'recharts';
import { BarChart3, Utensils, TrendingUp, Gauge, Star } from 'lucide-react';
import StatCard from '../../components/dashboard/StatCard';
import { SkeletonStatGrid } from '../../components/common/SkeletonLoader';
import { fetchAnalytics } from '../../store/slices/adminSlice';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PALETTE = ['#16a34a', '#f59e0b', '#0ea5e9', '#a855f7', '#ef4444', '#14b8a6', '#f97316'];

const STATUS_LABELS = { assigned: 'Assigned', picked_up: 'Picked Up', on_the_way: 'On the way', delivered: 'Delivered', cancelled: 'Cancelled' };
const RATING_LABELS = { 0: '0–1 ★', 1: '1–2 ★', 2: '2–3 ★', 3: '3–4 ★', 4: '4–5 ★', unrated: 'Unrated' };

const monthLabel = (m) => `${MONTH_LABELS[(m.month || 1) - 1]} ${String(m.year).slice(2)}`;

const ChartShell = ({ title, subtitle, children, empty }) => (
  <div className="glass-card space-y-4 p-6">
    <div>
      <h2 className="text-base font-bold text-secondary-900 dark:text-white">{title}</h2>
      {subtitle && <p className="text-xs text-secondary-400 dark:text-slate-500">{subtitle}</p>}
    </div>
    {empty ? (
      <div className="grid h-64 place-items-center rounded-xl border border-dashed border-secondary-200 text-sm text-secondary-400 dark:border-white/10 dark:text-slate-500">
        Not enough data yet
      </div>
    ) : (
      <div className="h-64 w-full">{children}</div>
    )}
  </div>
);

const tooltipStyle = { borderRadius: 12, border: '1px solid rgba(148,163,184,0.25)', fontSize: 13 };
const gridProps = { strokeDasharray: '3 3', stroke: 'currentColor', className: 'text-secondary-200 dark:text-white/10' };
const axisProps = { stroke: 'currentColor', tick: { fontSize: 12 } };

const Analytics = () => {
  const dispatch = useDispatch();
  const { analytics, analyticsStatus } = useSelector((state) => state.admin);

  useEffect(() => {
    dispatch(fetchAnalytics());
  }, [dispatch]);

  const isLoading = analyticsStatus === 'loading' && !analytics;

  const donationTrends = (analytics?.donationTrends || []).map((m) => ({ name: monthLabel(m), donations: m.donations, meals: m.meals }));
  const demandMonthly = (analytics?.demandForecasting?.monthly || []).map((m) => ({ name: monthLabel(m), mealsDonated: m.mealsDonated }));
  const hungerTrend = (analytics?.hungerPrediction?.trend || []).map((m) => ({ name: monthLabel(m), demand: m.demandMeals, delivered: m.deliveredMeals, gap: m.gapMeals }));
  const efficiencyMonthly = (analytics?.deliveryEfficiency?.monthly || []).map((m) => ({ name: monthLabel(m), avgDurationMinutes: m.avgDurationMinutes, deliveries: m.deliveries }));
  const statusBreakdown = (analytics?.deliveryEfficiency?.statusBreakdown || []).map((s) => ({ name: STATUS_LABELS[s.status] || s.status, count: s.count }));
  const topVolunteers = (analytics?.volunteerPerformance?.topVolunteers || []).map((v) => ({ name: v.name, deliveries: v.completedDeliveries, rating: v.rating }));
  const ratingDistribution = (analytics?.volunteerPerformance?.ratingDistribution || []).map((b) => ({ name: RATING_LABELS[b.bucket] ?? `${b.bucket}`, count: b.count }));

  return (
    <div className="space-y-8">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <BarChart3 size={14} aria-hidden="true" /> AI Analytics
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Platform intelligence</h1>
        <p className="mt-2 max-w-2xl text-sm text-secondary-500 dark:text-slate-400">
          Every series below is computed live from real donation, delivery and partner records — hunger and demand
          projections are rule-based aggregations of actual NGO capacity and delivery history, never fabricated numbers.
        </p>
      </div>

      {isLoading ? (
        <SkeletonStatGrid count={4} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Daily NGO Capacity" value={analytics?.demandForecasting?.totalDailyCapacityMeals ?? 0} suffix=" meals" icon={Gauge} tone="primary" />
          <StatCard label="Projected Next Month" value={analytics?.demandForecasting?.projectedNextMonthMeals ?? 0} suffix=" meals" icon={TrendingUp} tone="accent" />
          <StatCard label="Avg. Daily Meals Delivered" value={analytics?.hungerPrediction?.avgDailyDeliveredMeals ?? 0} icon={Utensils} tone="success" />
          <StatCard label="Delivery Success Rate" value={analytics?.deliveryEfficiency?.successRate ?? 0} suffix="%" icon={Gauge} tone="warning" />
        </div>
      )}

      <ChartShell title="Donation Trends" subtitle="Donations logged and meals represented, last 6 months" empty={!isLoading && donationTrends.length === 0}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={donationTrends} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="adminDonationsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#16a34a" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="adminMealsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="name" {...axisProps} />
            <YAxis allowDecimals={false} {...axisProps} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="donations" name="Donations" stroke="#16a34a" fill="url(#adminDonationsGradient)" strokeWidth={2} />
            <Area type="monotone" dataKey="meals" name="Meals represented" stroke="#0ea5e9" fill="url(#adminMealsGradient)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartShell>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartShell
          title="Demand Forecasting"
          subtitle={`Trailing 3-month average projects ~${analytics?.demandForecasting?.projectedNextMonthMeals ?? 0} meals donated next month`}
          empty={!isLoading && demandMonthly.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={demandMonthly} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="name" {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="mealsDonated" name="Meals donated" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartShell>

        <ChartShell
          title="Hunger Prediction"
          subtitle={`Estimated daily gap: ${analytics?.hungerPrediction?.estimatedDailyGapMeals ?? 0} meals (NGO capacity vs. real delivery rate)`}
          empty={!isLoading && hungerTrend.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={hungerTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="name" {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="demand" name="Demand (capacity-based)" stroke="#a855f7" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="delivered" name="Delivered" stroke="#16a34a" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="gap" name="Unmet gap" stroke="#ef4444" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartShell>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartShell title="Delivery Efficiency" subtitle="Average completion time and volume per month" empty={!isLoading && efficiencyMonthly.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={efficiencyMonthly} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="name" {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="avgDurationMinutes" name="Avg. duration (min)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              <Bar dataKey="deliveries" name="Deliveries completed" fill="#16a34a" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartShell>

        <ChartShell title="Deliveries by status" subtitle="All-time breakdown across the fleet" empty={!isLoading && statusBreakdown.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={statusBreakdown} dataKey="count" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                {statusBreakdown.map((entry, index) => <Cell key={entry.name} fill={PALETTE[index % PALETTE.length]} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartShell>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartShell title="Top Volunteers" subtitle="Ranked by completed deliveries" empty={!isLoading && topVolunteers.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topVolunteers} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 0 }}>
              <CartesianGrid {...gridProps} horizontal={false} />
              <XAxis type="number" allowDecimals={false} {...axisProps} />
              <YAxis type="category" dataKey="name" width={110} {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="deliveries" name="Completed deliveries" fill="#16a34a" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartShell>

        <ChartShell title="Volunteer rating distribution" subtitle="How approved volunteers are rated by NGOs" empty={!isLoading && ratingDistribution.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={ratingDistribution} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="name" {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="count" name="Volunteers" radius={[6, 6, 0, 0]}>
                {ratingDistribution.map((entry, index) => <Cell key={entry.name} fill={PALETTE[index % PALETTE.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartShell>
      </div>

      {!isLoading && (analytics?.volunteerPerformance?.topVolunteers || []).length > 0 && (
        <div className="glass-card overflow-hidden p-0">
          <div className="border-b border-secondary-200/70 px-6 py-4 dark:border-white/10">
            <h2 className="text-base font-bold text-secondary-900 dark:text-white">Volunteer leaderboard</h2>
          </div>
          <ul className="divide-y divide-secondary-200/70 dark:divide-white/10">
            {analytics.volunteerPerformance.topVolunteers.map((v, i) => (
              <li key={v.id} className="flex items-center gap-4 px-6 py-3.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-secondary-900 dark:text-white">{v.name}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-secondary-600 dark:text-slate-300">
                  <Star size={14} className="text-warning" fill="currentColor" aria-hidden="true" /> {v.rating?.toFixed(1) ?? '—'}
                </span>
                <span className="text-sm text-secondary-500 dark:text-slate-400">{v.completedDeliveries} deliveries</span>
                <span className="text-sm text-secondary-500 dark:text-slate-400">{v.rewardsPoints} pts</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default Analytics;
