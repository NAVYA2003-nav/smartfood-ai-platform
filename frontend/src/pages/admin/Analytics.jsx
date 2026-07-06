import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ResponsiveContainer, AreaChart, Area, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell,
} from 'recharts';
import { BarChart3, Utensils, TrendingUp, Gauge, Star, IndianRupee, Users, MapPin, CalendarRange } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import StatCard from '../../components/dashboard/StatCard';
import { SkeletonStatGrid } from '../../components/common/SkeletonLoader';
import { fetchAnalytics } from '../../store/slices/adminSlice';

const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const PALETTE = ['#16a34a', '#f59e0b', '#0ea5e9', '#a855f7', '#ef4444', '#14b8a6', '#f97316'];

const formatINR = (n) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;

// Green-intensity background for retention heatmap cells
const retentionStyle = (value) => {
  if (value === null || value === undefined) return { background: 'transparent' };
  const alpha = 0.08 + (Math.min(100, Math.max(0, value)) / 100) * 0.55;
  return { backgroundColor: `rgba(22, 163, 74, ${alpha.toFixed(2)})` };
};

const monthLabel = (t, m) => `${t(`common.months.${MONTH_KEYS[(m.month || 1) - 1]}`)} ${String(m.year).slice(2)}`;

const ChartShell = ({ title, subtitle, children, empty }) => {
  const { t } = useTranslation();
  return (
  <div className="glass-card space-y-4 p-6">
    <div>
      <h2 className="text-base font-bold text-secondary-900 dark:text-white">{title}</h2>
      {subtitle && <p className="text-xs text-secondary-400 dark:text-slate-500">{subtitle}</p>}
    </div>
    {empty ? (
      <div className="grid h-64 place-items-center rounded-xl border border-dashed border-secondary-200 text-sm text-secondary-400 dark:border-white/10 dark:text-slate-500">
        {t('admin.analyticsPage.notEnoughData')}
      </div>
    ) : (
      <div className="h-64 w-full">{children}</div>
    )}
  </div>
  );
};

const tooltipStyle = { borderRadius: 12, border: '1px solid rgba(148,163,184,0.25)', fontSize: 13 };
const gridProps = { strokeDasharray: '3 3', stroke: 'currentColor', className: 'text-secondary-200 dark:text-white/10' };
const axisProps = { stroke: 'currentColor', tick: { fontSize: 12 } };

const Analytics = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { analytics, analyticsStatus } = useSelector((state) => state.admin);

  useEffect(() => {
    dispatch(fetchAnalytics());
  }, [dispatch]);

  const isLoading = analyticsStatus === 'loading' && !analytics;

  const donationTrends = (analytics?.donationTrends || []).map((m) => ({ name: monthLabel(t, m), donations: m.donations, meals: m.meals }));
  const demandMonthly = (analytics?.demandForecasting?.monthly || []).map((m) => ({ name: monthLabel(t, m), mealsDonated: m.mealsDonated }));
  const hungerTrend = (analytics?.hungerPrediction?.trend || []).map((m) => ({ name: monthLabel(t, m), demand: m.demandMeals, delivered: m.deliveredMeals, gap: m.gapMeals }));
  const efficiencyMonthly = (analytics?.deliveryEfficiency?.monthly || []).map((m) => ({ name: monthLabel(t, m), avgDurationMinutes: m.avgDurationMinutes, deliveries: m.deliveries }));
  const statusBreakdown = (analytics?.deliveryEfficiency?.statusBreakdown || []).map((s) => ({ name: t(`admin.analyticsPage.statuses.${s.status}`, s.status), count: s.count }));
  const topVolunteers = (analytics?.volunteerPerformance?.topVolunteers || []).map((v) => ({ name: v.name, deliveries: v.completedDeliveries, rating: v.rating }));
  const ratingDistribution = (analytics?.volunteerPerformance?.ratingDistribution || []).map((b) => ({ name: t(`admin.analyticsPage.ratingBuckets.${b.bucket}`, `${b.bucket}`), count: b.count }));

  const revenueMonthly = (analytics?.revenue?.monthly || []).map((m) => ({ name: monthLabel(t, m), revenue: m.totalAmount, mealsSponsored: m.mealsSponsored }));
  const revenueByPurpose = (analytics?.revenue?.byPurpose || []).map((p) => ({ name: t(`admin.analyticsPage.purposes.${p.purpose}`, p.purpose), amount: p.amount, count: p.count }));
  const avgDonationValue = analytics?.revenue?.totalRevenue && revenueMonthly.length
    ? Math.round(analytics.revenue.totalRevenue / Math.max(1, revenueByPurpose.reduce((sum, p) => sum + p.count, 0)))
    : 0;

  const cohorts = analytics?.cohorts?.cohorts || [];

  const topRegions = (analytics?.geographic?.topRegions || []).map((r) => ({ name: r.label, meals: r.meals, donations: r.donations }));

  const forecastDaily = (analytics?.donationForecast?.daily || []).map((d) => ({ name: d.date?.slice(5) ?? '', predicted: d.total }));
  const forecastWeeklyTotal = (analytics?.donationForecast?.weekly || []).reduce((sum, w) => sum + (w.predicted || 0), 0);
  const forecastMonthlyTotal = (analytics?.donationForecast?.monthly || []).reduce((sum, m) => sum + (m.predicted || 0), 0);

  return (
    <div className="space-y-8">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <BarChart3 size={14} aria-hidden="true" /> {t('admin.analyticsPage.eyebrow')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('admin.analyticsPage.heading')}</h1>
        <p className="mt-2 max-w-2xl text-sm text-secondary-500 dark:text-slate-400">
          {t('admin.analyticsPage.subheading')}
        </p>
      </div>

      {isLoading ? (
        <SkeletonStatGrid count={4} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label={t('admin.analyticsPage.dailyNgoCapacity')} value={analytics?.demandForecasting?.totalDailyCapacityMeals ?? 0} suffix=" meals" icon={Gauge} tone="primary" />
          <StatCard label={t('admin.analyticsPage.projectedNextMonth')} value={analytics?.demandForecasting?.projectedNextMonthMeals ?? 0} suffix=" meals" icon={TrendingUp} tone="accent" />
          <StatCard label={t('admin.analyticsPage.avgDailyMealsDelivered')} value={analytics?.hungerPrediction?.avgDailyDeliveredMeals ?? 0} icon={Utensils} tone="success" />
          <StatCard label={t('admin.analyticsPage.deliverySuccessRate')} value={analytics?.deliveryEfficiency?.successRate ?? 0} suffix="%" icon={Gauge} tone="warning" />
        </div>
      )}

      <ChartShell title={t('admin.analyticsPage.donationTrends')} subtitle={t('admin.analyticsPage.donationTrendsSub')} empty={!isLoading && donationTrends.length === 0}>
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
            <Area type="monotone" dataKey="donations" name={t('admin.analyticsPage.donationsSeries')} stroke="#16a34a" fill="url(#adminDonationsGradient)" strokeWidth={2} />
            <Area type="monotone" dataKey="meals" name={t('admin.analyticsPage.mealsRepresented')} stroke="#0ea5e9" fill="url(#adminMealsGradient)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartShell>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartShell
          title={t('admin.analyticsPage.demandForecasting')}
          subtitle={t('admin.analyticsPage.demandForecastingSub', { count: analytics?.demandForecasting?.projectedNextMonthMeals ?? 0 })}
          empty={!isLoading && demandMonthly.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={demandMonthly} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="name" {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="mealsDonated" name={t('admin.analyticsPage.mealsDonated')} fill="#0ea5e9" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartShell>

        <ChartShell
          title={t('admin.analyticsPage.hungerPrediction')}
          subtitle={t('admin.analyticsPage.hungerPredictionSub', { count: analytics?.hungerPrediction?.estimatedDailyGapMeals ?? 0 })}
          empty={!isLoading && hungerTrend.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={hungerTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="name" {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="demand" name={t('admin.analyticsPage.demandCapacityBased')} stroke="#a855f7" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="delivered" name={t('admin.analyticsPage.delivered')} stroke="#16a34a" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="gap" name={t('admin.analyticsPage.unmetGap')} stroke="#ef4444" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartShell>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartShell title={t('admin.analyticsPage.deliveryEfficiency')} subtitle={t('admin.analyticsPage.deliveryEfficiencySub')} empty={!isLoading && efficiencyMonthly.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={efficiencyMonthly} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="name" {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="avgDurationMinutes" name={t('admin.analyticsPage.avgDurationMin')} fill="#f59e0b" radius={[6, 6, 0, 0]} />
              <Bar dataKey="deliveries" name={t('admin.analyticsPage.deliveriesCompleted')} fill="#16a34a" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartShell>

        <ChartShell title={t('admin.analyticsPage.deliveriesByStatus')} subtitle={t('admin.analyticsPage.deliveriesByStatusSub')} empty={!isLoading && statusBreakdown.length === 0}>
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
        <ChartShell title={t('admin.analyticsPage.topVolunteers')} subtitle={t('admin.analyticsPage.topVolunteersSub')} empty={!isLoading && topVolunteers.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topVolunteers} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 0 }}>
              <CartesianGrid {...gridProps} horizontal={false} />
              <XAxis type="number" allowDecimals={false} {...axisProps} />
              <YAxis type="category" dataKey="name" width={110} {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="deliveries" name={t('admin.analyticsPage.completedDeliveries')} fill="#16a34a" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartShell>

        <ChartShell title={t('admin.analyticsPage.ratingDistribution')} subtitle={t('admin.analyticsPage.ratingDistributionSub')} empty={!isLoading && ratingDistribution.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={ratingDistribution} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="name" {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="count" name={t('admin.analyticsPage.volunteersSeries')} radius={[6, 6, 0, 0]}>
                {ratingDistribution.map((entry, index) => <Cell key={entry.name} fill={PALETTE[index % PALETTE.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartShell>
      </div>

      {!isLoading && (analytics?.volunteerPerformance?.topVolunteers || []).length > 0 && (
        <div className="glass-card overflow-hidden p-0">
          <div className="border-b border-secondary-200/70 px-6 py-4 dark:border-white/10">
            <h2 className="text-base font-bold text-secondary-900 dark:text-white">{t('admin.analyticsPage.volunteerLeaderboard')}</h2>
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
                <span className="text-sm text-secondary-500 dark:text-slate-400">{t('admin.analyticsPage.deliveriesCount', { count: v.completedDeliveries })}</span>
                <span className="text-sm text-secondary-500 dark:text-slate-400">{t('admin.analyticsPage.ptsCount', { count: v.rewardsPoints })}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ── Revenue & Sponsorships ──────────────────────────────────── */}
      <div>
        <h2 className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <IndianRupee size={14} aria-hidden="true" /> {t('admin.analyticsPage.revenueSponsorships')}
        </h2>

        {isLoading ? (
          <SkeletonStatGrid count={3} />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard label={t('admin.analyticsPage.totalRevenue6mo')} value={analytics?.revenue?.totalRevenue ?? 0} prefix="₹" icon={IndianRupee} tone="primary" />
            <StatCard label={t('admin.analyticsPage.mealsSponsored6mo')} value={analytics?.revenue?.totalMealsSponsored ?? 0} icon={Utensils} tone="success" />
            <StatCard label={t('admin.analyticsPage.avgSponsorshipValue')} value={avgDonationValue} prefix="₹" icon={TrendingUp} tone="accent" />
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <ChartShell title={t('admin.analyticsPage.monthlyRevenue')} subtitle={t('admin.analyticsPage.monthlyRevenueSub')} empty={!isLoading && revenueMonthly.every((m) => m.revenue === 0)}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueMonthly} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="name" {...axisProps} />
                <YAxis allowDecimals={false} {...axisProps} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value, name) => (name === t('admin.analyticsPage.revenueInr') ? formatINR(value) : value)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="revenue" name={t('admin.analyticsPage.revenueInr')} fill="#16a34a" radius={[6, 6, 0, 0]} />
                <Bar dataKey="mealsSponsored" name={t('admin.analyticsPage.mealsSponsoredSeries')} fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartShell>

          <ChartShell title={t('admin.analyticsPage.revenueByPurpose')} subtitle={t('admin.analyticsPage.revenueByPurposeSub')} empty={!isLoading && revenueByPurpose.length === 0}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={revenueByPurpose} dataKey="amount" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                  {revenueByPurpose.map((entry, index) => <Cell key={entry.name} fill={PALETTE[index % PALETTE.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatINR(value)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartShell>
        </div>
      </div>

      {/* ── Cohort Retention ─────────────────────────────────────────── */}
      <div>
        <h2 className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <Users size={14} aria-hidden="true" /> {t('admin.analyticsPage.cohortRetention')}
        </h2>
        <div className="glass-card space-y-4 p-6">
          <div>
            <h3 className="text-base font-bold text-secondary-900 dark:text-white">{t('admin.analyticsPage.monthlySignupCohorts')}</h3>
            <p className="text-xs text-secondary-400 dark:text-slate-500">
              {t('admin.analyticsPage.cohortRetentionSub')}
            </p>
          </div>
          {!isLoading && cohorts.length === 0 ? (
            <div className="grid h-32 place-items-center rounded-xl border border-dashed border-secondary-200 text-sm text-secondary-400 dark:border-white/10 dark:text-slate-500">
              {t('admin.analyticsPage.notEnoughData')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] border-separate border-spacing-1 text-center text-xs">
                <thead>
                  <tr className="text-secondary-400 dark:text-slate-500">
                    <th className="px-2 py-1 text-left font-semibold">{t('admin.analyticsPage.colCohort')}</th>
                    <th className="px-2 py-1 font-semibold">{t('admin.analyticsPage.colSize')}</th>
                    {Array.from({ length: 6 }, (_, i) => (
                      <th key={i} className="px-2 py-1 font-semibold">M{i}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cohorts.map((c) => (
                    <tr key={`${c.year}-${c.month}`}>
                      <td className="px-2 py-1.5 text-left font-semibold text-secondary-700 dark:text-slate-300">{monthLabel(t, c)}</td>
                      <td className="px-2 py-1.5 text-secondary-500 dark:text-slate-400">{c.size}</td>
                      {c.retention.map((value, i) => (
                        <td key={i} className="rounded-lg px-2 py-1.5 font-semibold text-secondary-700 dark:text-slate-100" style={retentionStyle(value)}>
                          {value === null ? '—' : `${value}%`}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ── Geographic Hotspots ──────────────────────────────────────── */}
      <ChartShell
        title={(<span className="inline-flex items-center gap-1.5"><MapPin size={16} className="text-primary" aria-hidden="true" /> {t('admin.analyticsPage.geographicHotspots')}</span>)}
        subtitle={t('admin.analyticsPage.geographicHotspotsSub')}
        empty={!isLoading && topRegions.length === 0}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={topRegions} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 0 }}>
            <CartesianGrid {...gridProps} horizontal={false} />
            <XAxis type="number" allowDecimals={false} {...axisProps} />
            <YAxis type="category" dataKey="name" width={110} {...axisProps} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="meals" name={t('admin.analyticsPage.mealsSeries')} fill="#16a34a" radius={[0, 6, 6, 0]} />
            <Bar dataKey="donations" name={t('admin.analyticsPage.donationsRegionSeries')} fill="#0ea5e9" radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartShell>

      {/* ── Donation Forecast ────────────────────────────────────────── */}
      <div>
        <h2 className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <CalendarRange size={14} aria-hidden="true" /> {t('admin.analyticsPage.donationForecast')}
        </h2>
        {isLoading ? (
          <SkeletonStatGrid count={2} />
        ) : (
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatCard label={t('admin.analyticsPage.next4Weeks')} value={forecastWeeklyTotal} suffix=" meals" icon={CalendarRange} tone="primary" />
            <StatCard label={t('admin.analyticsPage.next3Months')} value={forecastMonthlyTotal} suffix=" meals" icon={CalendarRange} tone="accent" />
          </div>
        )}
        <ChartShell title={t('admin.analyticsPage.sevenDayForecast')} subtitle={t('admin.analyticsPage.sevenDayForecastSub')} empty={!isLoading && forecastDaily.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={forecastDaily} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="name" {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="predicted" name={t('admin.analyticsPage.predictedMeals')} stroke="#a855f7" strokeWidth={2} dot />
            </LineChart>
          </ResponsiveContainer>
        </ChartShell>
      </div>
    </div>
  );
};

export default Analytics;
