import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, BarChart, Bar, Legend,
} from 'recharts';
import { BarChart3, Soup, Utensils, Scale, Leaf, Droplets } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import StatCard from '../../components/dashboard/StatCard';
import { SkeletonStatGrid } from '../../components/common/SkeletonLoader';
import { fetchDonationStats } from '../../store/slices/donationSlice';

const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const PALETTE = ['#16a34a', '#f59e0b', '#0ea5e9', '#a855f7', '#ef4444', '#14b8a6', '#f97316'];

const ChartShell = ({ title, children, empty }) => {
  const { t } = useTranslation();
  return (
  <div className="glass-card space-y-4 p-6">
    <h2 className="text-base font-bold text-secondary-900 dark:text-white">{title}</h2>
    {empty ? (
      <div className="grid h-64 place-items-center rounded-xl border border-dashed border-secondary-200 text-sm text-secondary-400 dark:border-white/10 dark:text-slate-500">
        {t('donorAnalyticsPage.notEnoughData')}
      </div>
    ) : (
      <div className="h-64 w-full">{children}</div>
    )}
  </div>
  );
};

const Analytics = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { stats, statsStatus } = useSelector((state) => state.donations);

  useEffect(() => {
    dispatch(fetchDonationStats());
  }, [dispatch]);

  const totals = stats?.totals || { totalDonations: 0, totalMealsSaved: 0, totalQuantity: 0, co2SavedKg: 0, waterSavedLiters: 0 };
  const byStatus = stats?.byStatus || [];
  const byCategory = stats?.byCategory || [];
  const monthly = stats?.monthly || [];

  const monthlyData = monthly.map((m) => ({
    name: `${t(`common.months.${MONTH_KEYS[(m.month || 1) - 1]}`)} ${String(m.year).slice(2)}`,
    donations: m.count,
    meals: m.meals,
  }));

  const categoryData = byCategory.map((c) => ({
    name: t(`donation.categories.${c.category}`, c.category),
    count: c.count,
    meals: c.meals,
  }));

  const statusData = byStatus.map((s) => ({
    name: t(`donation.status.${s.status}`, s.status),
    count: s.count,
  }));

  const isLoading = statsStatus === 'loading' && !stats;

  return (
    <div className="space-y-8">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <BarChart3 size={14} aria-hidden="true" /> {t('donorAnalyticsPage.eyebrow')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('donorAnalyticsPage.heading')}</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">{t('donorAnalyticsPage.subheading')}</p>
      </div>

      {isLoading ? (
        <SkeletonStatGrid count={5} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard label={t('donorAnalyticsPage.totalDonations')} value={totals.totalDonations} icon={Soup} tone="primary" />
          <StatCard label={t('donorAnalyticsPage.mealsSaved')} value={totals.totalMealsSaved} icon={Utensils} tone="accent" />
          <StatCard label={t('donorAnalyticsPage.totalQuantityShared')} value={Math.round(totals.totalQuantity || 0)} icon={Scale} tone="success" />
          <StatCard label={t('donorAnalyticsPage.co2Saved')} value={totals.co2SavedKg || 0} suffix=" kg" icon={Leaf} tone="success" />
          <StatCard label={t('donorAnalyticsPage.waterSaved')} value={totals.waterSavedLiters || 0} suffix=" L" icon={Droplets} tone="warning" />
        </div>
      )}

      <ChartShell title={t('donorAnalyticsPage.donationsMealsOverTime')} empty={!isLoading && monthlyData.length === 0}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={monthlyData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="donationsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#16a34a" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="mealsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-secondary-200 dark:text-white/10" />
            <XAxis dataKey="name" stroke="currentColor" className="text-xs text-secondary-400" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} stroke="currentColor" className="text-xs text-secondary-400" tick={{ fontSize: 12 }} />
            <Tooltip
              contentStyle={{ background: '#0F172A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }}
              labelStyle={{ color: '#fff', fontWeight: 700, marginBottom: 4 }}
              itemStyle={{ color: '#94a3b8' }}
              cursor={{ fill: 'rgba(226,55,68,0.05)' }}
            />
            <Legend wrapperStyle={{ fontSize: 12, marginTop: 8 }} />
            <Area type="monotone" dataKey="donations" name={t('donorAnalyticsPage.donationsSeries')} stroke="#16a34a" fill="url(#donationsGradient)" strokeWidth={2.5} dot={false} />
            <Area type="monotone" dataKey="meals" name={t('donorAnalyticsPage.mealsSavedSeries')} stroke="#0ea5e9" fill="url(#mealsGradient)" strokeWidth={2.5} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartShell>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartShell title={t('donorAnalyticsPage.donationsByCategory')} empty={!isLoading && categoryData.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={categoryData} dataKey="count" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                {categoryData.map((entry, index) => (
                  <Cell key={entry.name} fill={PALETTE[index % PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#0F172A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }}
              labelStyle={{ color: '#fff', fontWeight: 700, marginBottom: 4 }}
              itemStyle={{ color: '#94a3b8' }}
              cursor={{ fill: 'rgba(226,55,68,0.05)' }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartShell>

        <ChartShell title={t('donorAnalyticsPage.donationsByStatus')} empty={!isLoading && statusData.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={statusData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-secondary-200 dark:text-white/10" />
              <XAxis dataKey="name" stroke="currentColor" tick={{ fontSize: 11 }} interval={0} angle={-25} textAnchor="end" height={60} />
              <YAxis allowDecimals={false} stroke="currentColor" tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ background: '#0F172A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }}
              labelStyle={{ color: '#fff', fontWeight: 700, marginBottom: 4 }}
              itemStyle={{ color: '#94a3b8' }}
              cursor={{ fill: 'rgba(226,55,68,0.05)' }} />
              <Bar dataKey="count" name={t('donorAnalyticsPage.donationsSeries')} fill="#0ea5e9" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartShell>
      </div>
    </div>
  );
};

export default Analytics;
