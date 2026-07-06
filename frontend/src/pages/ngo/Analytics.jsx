import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, BarChart, Bar, Legend,
} from 'recharts';
import { BarChart3, Soup, Utensils, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import StatCard from '../../components/dashboard/StatCard';
import { SkeletonStatGrid } from '../../components/common/SkeletonLoader';
import { fetchNgoAnalytics } from '../../store/slices/ngoSlice';

const DELIVERY_STATUS_KEYS = {
  assigned: 'admin.deliveriesPage.assigned',
  picked_up: 'admin.deliveriesPage.pickedUp',
  on_the_way: 'admin.deliveriesPage.onTheWay',
  delivered: 'admin.deliveriesPage.delivered',
  cancelled: 'admin.deliveriesPage.cancelled',
};

const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const PALETTE = ['#16a34a', '#f59e0b', '#0ea5e9', '#a855f7', '#ef4444', '#14b8a6', '#f97316'];

const monthLabel = (t, m) => `${t(`common.months.${MONTH_KEYS[(m.month || 1) - 1]}`)} ${String(m.year).slice(2)}`;

const ChartShell = ({ title, children, empty }) => {
  const { t } = useTranslation();
  return (
  <div className="glass-card space-y-4 p-6">
    <h2 className="text-base font-bold text-secondary-900 dark:text-white">{title}</h2>
    {empty ? (
      <div className="grid h-64 place-items-center rounded-xl border border-dashed border-secondary-200 text-sm text-secondary-400 dark:border-white/10 dark:text-slate-500">
        {t('ngoAnalyticsPage.notEnoughData')}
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
  const { analytics, analyticsStatus } = useSelector((state) => state.ngo);

  useEffect(() => {
    dispatch(fetchNgoAnalytics());
  }, [dispatch]);

  const isLoading = analyticsStatus === 'loading' && !analytics;

  const receivedData = (analytics?.monthlyFoodReceived || []).map((m) => ({
    name: monthLabel(t, m),
    donations: m.donationsReceived,
    meals: m.mealsReceived,
  }));

  const distributedData = (analytics?.mealsDistributedMonthly || []).map((m) => ({
    name: monthLabel(t, m),
    mealsDistributed: m.mealsDistributed,
    deliveries: m.deliveriesCompleted,
  }));

  const categoryData = (analytics?.donationCategories || []).map((c) => ({
    name: t(`donation.categories.${c.category}`, c.category),
    count: c.count,
    meals: c.meals,
  }));

  const statusData = (analytics?.deliveryStatusBreakdown || []).map((s) => ({
    name: DELIVERY_STATUS_KEYS[s.status] ? t(DELIVERY_STATUS_KEYS[s.status]) : s.status,
    count: s.count,
  }));

  return (
    <div className="space-y-8">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <BarChart3 size={14} aria-hidden="true" /> {t('ngoAnalyticsPage.eyebrow')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('ngoAnalyticsPage.heading')}</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          {t('ngoAnalyticsPage.subheading')}
        </p>
      </div>

      {isLoading ? (
        <SkeletonStatGrid count={3} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label={t('ngoAnalyticsPage.totalDeliveries')} value={analytics?.totalDeliveries ?? 0} icon={Soup} tone="primary" />
          <StatCard label={t('ngoAnalyticsPage.delivered')} value={analytics?.deliveredCount ?? 0} icon={Utensils} tone="accent" />
          <StatCard label={t('ngoAnalyticsPage.deliverySuccessRate')} value={analytics?.deliverySuccessRate ?? 0} suffix="%" icon={TrendingUp} tone="success" />
        </div>
      )}

      <ChartShell title={t('ngoAnalyticsPage.foodReceivedOverTime')} empty={!isLoading && receivedData.length === 0}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={receivedData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="ngoDonationsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#16a34a" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="ngoMealsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-secondary-200 dark:text-white/10" />
            <XAxis dataKey="name" stroke="currentColor" className="text-xs text-secondary-400" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} stroke="currentColor" className="text-xs text-secondary-400" tick={{ fontSize: 12 }} />
            <Tooltip contentStyle={{ background: '#0F172A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }}
              labelStyle={{ color: '#fff', fontWeight: 700, marginBottom: 4 }}
              itemStyle={{ color: '#94a3b8' }}
              cursor={{ fill: 'rgba(226,55,68,0.05)' }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="donations" name={t('ngoAnalyticsPage.donationsReceived')} stroke="#16a34a" fill="url(#ngoDonationsGradient)" strokeWidth={2} />
            <Area type="monotone" dataKey="meals" name={t('ngoAnalyticsPage.mealsReceived')} stroke="#0ea5e9" fill="url(#ngoMealsGradient)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartShell>

      <ChartShell title={t('ngoAnalyticsPage.mealsDistributedOverTime')} empty={!isLoading && distributedData.length === 0}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={distributedData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-secondary-200 dark:text-white/10" />
            <XAxis dataKey="name" stroke="currentColor" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} stroke="currentColor" tick={{ fontSize: 12 }} />
            <Tooltip contentStyle={{ background: '#0F172A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }}
              labelStyle={{ color: '#fff', fontWeight: 700, marginBottom: 4 }}
              itemStyle={{ color: '#94a3b8' }}
              cursor={{ fill: 'rgba(226,55,68,0.05)' }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="mealsDistributed" name={t('ngoAnalyticsPage.mealsDistributed')} fill="#16a34a" radius={[6, 6, 0, 0]} />
            <Bar dataKey="deliveries" name={t('ngoAnalyticsPage.deliveriesCompleted')} fill="#a855f7" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartShell>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartShell title={t('ngoAnalyticsPage.donationsByCategory')} empty={!isLoading && categoryData.length === 0}>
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

        <ChartShell title={t('ngoAnalyticsPage.deliveriesByStatus')} empty={!isLoading && statusData.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={statusData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-secondary-200 dark:text-white/10" />
              <XAxis dataKey="name" stroke="currentColor" tick={{ fontSize: 11 }} interval={0} angle={-25} textAnchor="end" height={60} />
              <YAxis allowDecimals={false} stroke="currentColor" tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ background: '#0F172A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }}
              labelStyle={{ color: '#fff', fontWeight: 700, marginBottom: 4 }}
              itemStyle={{ color: '#94a3b8' }}
              cursor={{ fill: 'rgba(226,55,68,0.05)' }} />
              <Bar dataKey="count" name={t('ngoAnalyticsPage.deliveriesSeries')} fill="#0ea5e9" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartShell>
      </div>
    </div>
  );
};

export default Analytics;
