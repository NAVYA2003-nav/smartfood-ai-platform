import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, BarChart, Bar, Legend,
} from 'recharts';
import { BarChart3, Soup, Utensils, Scale } from 'lucide-react';
import StatCard from '../../components/dashboard/StatCard';
import { SkeletonStatGrid } from '../../components/common/SkeletonLoader';
import { fetchDonationStats } from '../../store/slices/donationSlice';

const STATUS_LABELS = {
  pending: 'Pending',
  ngo_assigned: 'NGO Assigned',
  volunteer_assigned: 'Volunteer Assigned',
  picked_up: 'Picked Up',
  in_transit: 'In Transit',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  expired: 'Expired',
};

const CATEGORY_LABELS = {
  cooked_meals: 'Cooked Meals',
  bakery: 'Bakery',
  produce: 'Produce',
  packaged: 'Packaged',
  dairy: 'Dairy',
  beverages: 'Beverages',
  other: 'Other',
};

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const PALETTE = ['#16a34a', '#f59e0b', '#0ea5e9', '#a855f7', '#ef4444', '#14b8a6', '#f97316'];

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

const Analytics = () => {
  const dispatch = useDispatch();
  const { stats, statsStatus } = useSelector((state) => state.donations);

  useEffect(() => {
    dispatch(fetchDonationStats());
  }, [dispatch]);

  const totals = stats?.totals || { totalDonations: 0, totalMealsSaved: 0, totalQuantity: 0 };
  const byStatus = stats?.byStatus || [];
  const byCategory = stats?.byCategory || [];
  const monthly = stats?.monthly || [];

  const monthlyData = monthly.map((m) => ({
    name: `${MONTH_LABELS[(m.month || 1) - 1]} ${String(m.year).slice(2)}`,
    donations: m.count,
    meals: m.meals,
  }));

  const categoryData = byCategory.map((c) => ({
    name: CATEGORY_LABELS[c.category] || c.category,
    count: c.count,
    meals: c.meals,
  }));

  const statusData = byStatus.map((s) => ({
    name: STATUS_LABELS[s.status] || s.status,
    count: s.count,
  }));

  const isLoading = statsStatus === 'loading' && !stats;

  return (
    <div className="space-y-8">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <BarChart3 size={14} aria-hidden="true" /> Analytics
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Your impact, visualised</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">A breakdown of every donation you've shared so far.</p>
      </div>

      {isLoading ? (
        <SkeletonStatGrid count={3} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total Donations" value={totals.totalDonations} icon={Soup} tone="primary" />
          <StatCard label="Meals Saved" value={totals.totalMealsSaved} icon={Utensils} tone="accent" />
          <StatCard label="Total Quantity Shared" value={Math.round(totals.totalQuantity || 0)} icon={Scale} tone="success" />
        </div>
      )}

      <ChartShell title="Donations over time (last 6 months)" empty={!isLoading && monthlyData.length === 0}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={monthlyData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="donationsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#16a34a" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-secondary-200 dark:text-white/10" />
            <XAxis dataKey="name" stroke="currentColor" className="text-xs text-secondary-400" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} stroke="currentColor" className="text-xs text-secondary-400" tick={{ fontSize: 12 }} />
            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid rgba(148,163,184,0.25)', fontSize: 13 }} />
            <Area type="monotone" dataKey="donations" name="Donations" stroke="#16a34a" fill="url(#donationsGradient)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartShell>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartShell title="Donations by category" empty={!isLoading && categoryData.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={categoryData} dataKey="count" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                {categoryData.map((entry, index) => (
                  <Cell key={entry.name} fill={PALETTE[index % PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid rgba(148,163,184,0.25)', fontSize: 13 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartShell>

        <ChartShell title="Donations by status" empty={!isLoading && statusData.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={statusData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-secondary-200 dark:text-white/10" />
              <XAxis dataKey="name" stroke="currentColor" tick={{ fontSize: 11 }} interval={0} angle={-25} textAnchor="end" height={60} />
              <YAxis allowDecimals={false} stroke="currentColor" tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid rgba(148,163,184,0.25)', fontSize: 13 }} />
              <Bar dataKey="count" name="Donations" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartShell>
      </div>
    </div>
  );
};

export default Analytics;
