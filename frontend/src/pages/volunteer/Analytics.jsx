import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { BarChart3, CheckCircle2, TrendingUp, Star, Award } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import StatCard from '../../components/dashboard/StatCard';
import { SkeletonStatGrid } from '../../components/common/SkeletonLoader';
import { fetchVolunteerAnalytics } from '../../store/slices/volunteerSlice';

const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const monthLabel = (t, m) => `${t(`common.months.${MONTH_KEYS[(m.month || 1) - 1]}`)} ${String(m.year).slice(2)}`;
const PALETTE = ['#16a34a', '#94a3b8'];

const ChartShell = ({ title, children, empty }) => {
  const { t } = useTranslation();
  return (
  <div className="glass-card space-y-4 p-6">
    <h2 className="text-base font-bold text-secondary-900 dark:text-white">{title}</h2>
    {empty ? (
      <div className="grid h-64 place-items-center rounded-xl border border-dashed border-secondary-200 text-sm text-secondary-400 dark:border-white/10 dark:text-slate-500">
        {t('volunteerAnalyticsPage.notEnoughData')}
      </div>
    ) : (
      <div className="h-64 w-full">{children}</div>
    )}
  </div>
  );
};

/**
 * Recharts views over the volunteer's real delivery history — Deliveries
 * Completed and Distance Covered per month (both derived per-delivery via the
 * same haversine helper the backend uses elsewhere, no fabricated totals),
 * Success Rate (Delivered vs Cancelled), and the Rating Trend NGOs build up
 * for this volunteer over time.
 */
const Analytics = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { analytics, analyticsStatus } = useSelector((state) => state.volunteer);

  useEffect(() => {
    dispatch(fetchVolunteerAnalytics());
  }, [dispatch]);

  const isLoading = analyticsStatus === 'loading' && !analytics;

  const monthly = (analytics?.monthlyDeliveries || []).map((m) => ({
    name: monthLabel(t, m),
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
        { name: t('volunteerAnalyticsPage.delivered'), value: analytics.deliveredCount },
        { name: t('volunteerAnalyticsPage.cancelled'), value: analytics.cancelledCount },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <div className="space-y-8">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <BarChart3 size={14} aria-hidden="true" /> {t('volunteerAnalyticsPage.eyebrow')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('volunteerAnalyticsPage.heading')}</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          {t('volunteerAnalyticsPage.subheading')}
        </p>
      </div>

      {isLoading ? (
        <SkeletonStatGrid count={4} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label={t('volunteerAnalyticsPage.deliveriesCompleted')} value={analytics?.deliveredCount ?? 0} icon={CheckCircle2} tone="success" />
          <StatCard label={t('volunteerAnalyticsPage.successRate')} value={analytics?.successRate ?? 0} suffix="%" icon={TrendingUp} tone="accent" />
          <StatCard label={t('volunteerAnalyticsPage.averageRating')} value={analytics?.averageRating ?? 0} suffix="/5" icon={Star} tone="warning" />
          <StatCard label={t('volunteerAnalyticsPage.totalReviews')} value={analytics?.totalReviews ?? 0} icon={Award} tone="primary" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartShell title={t('volunteerAnalyticsPage.deliveriesCompletedChart')} empty={!isLoading && monthly.length === 0}>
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
              <Tooltip contentStyle={{ background: '#0F172A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }}
              labelStyle={{ color: '#fff', fontWeight: 700, marginBottom: 4 }}
              itemStyle={{ color: '#94a3b8' }}
              cursor={{ fill: 'rgba(226,55,68,0.05)' }} />
              <Area type="monotone" dataKey="deliveries" name={t('volunteerAnalyticsPage.deliveriesSeries')} stroke="#16a34a" fill="url(#volDeliveriesGradient)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartShell>

        <ChartShell title={t('volunteerAnalyticsPage.distanceCoveredChart')} empty={!isLoading && monthly.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="currentColor" className="text-secondary-400" />
              <YAxis tick={{ fontSize: 12 }} stroke="currentColor" className="text-secondary-400" />
              <Tooltip contentStyle={{ background: '#0F172A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }}
              labelStyle={{ color: '#fff', fontWeight: 700, marginBottom: 4 }}
              itemStyle={{ color: '#94a3b8' }}
              cursor={{ fill: 'rgba(226,55,68,0.05)' }} />
              <Bar dataKey="distanceKm" name={t('volunteerAnalyticsPage.distanceKmSeries')} fill="#0ea5e9" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartShell>

        <ChartShell title={t('volunteerAnalyticsPage.successRateChart')} empty={!isLoading && successData.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={successData} dataKey="value" nameKey="name" innerRadius={56} outerRadius={88} paddingAngle={3}>
                {successData.map((entry, i) => <Cell key={entry.name} fill={PALETTE[i % PALETTE.length]} />)}
              </Pie>
              <Legend />
              <Tooltip contentStyle={{ background: '#0F172A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }}
              labelStyle={{ color: '#fff', fontWeight: 700, marginBottom: 4 }}
              itemStyle={{ color: '#94a3b8' }}
              cursor={{ fill: 'rgba(226,55,68,0.05)' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartShell>

        <ChartShell title={t('volunteerAnalyticsPage.ratingTrendChart')} empty={!isLoading && ratingTrend.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={ratingTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="currentColor" className="text-secondary-400" />
              <YAxis domain={[0, 5]} allowDecimals={false} tick={{ fontSize: 12 }} stroke="currentColor" className="text-secondary-400" />
              <Tooltip contentStyle={{ background: '#0F172A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 }}
              labelStyle={{ color: '#fff', fontWeight: 700, marginBottom: 4 }}
              itemStyle={{ color: '#94a3b8' }}
              cursor={{ fill: 'rgba(226,55,68,0.05)' }} />
              <Line type="monotone" dataKey="score" name={t('volunteerAnalyticsPage.ratingSeries')} stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartShell>
      </div>
    </div>
  );
};

export default Analytics;
