import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Sparkles, ClipboardList, CheckCircle2, Truck, Soup, ArrowRight, MapPin, Navigation } from 'lucide-react';
import StatCard from '../../components/dashboard/StatCard';
import { SkeletonStatGrid } from '../../components/common/SkeletonLoader';
import Alert from '../../components/common/Alert';
import LiveActivityFeed from '../../components/common/LiveActivityFeed';
import { fetchNgoDashboard } from '../../store/slices/ngoSlice';
import useSocket from '../../hooks/useSocket';
import api from '../../services/api';

const NGO_EVENTS = ['donation:new', 'delivery:assigned', 'delivery:completed', 'donation:accepted'];

const DEV_FALLBACK = [
  { id: 'dev-1', eventName: 'donation:new',       title: 'New donation posted',    detail: 'Idli & Sambar · ~80 meals',         timestamp: new Date(Date.now() - 3 * 60 * 1000) },
  { id: 'dev-2', eventName: 'delivery:assigned',  title: 'Volunteer assigned',     detail: 'Ravi is heading to pick up Biryani', timestamp: new Date(Date.now() - 8 * 60 * 1000) },
  { id: 'dev-3', eventName: 'delivery:completed', title: 'Delivery completed',     detail: 'Dal Tadka delivered to Asha NGO',    timestamp: new Date(Date.now() - 18 * 60 * 1000) },
  { id: 'dev-4', eventName: 'donation:new',       title: 'New donation posted',    detail: 'Mixed Veg Curry · ~50 meals',        timestamp: new Date(Date.now() - 30 * 60 * 1000) },
];

const formatNgoEvent = (t, eventName, payload) => {
  switch (eventName) {
    case 'donation:new':
      return { title: t('ngo.events.newDonationTitle'), detail: payload?.foodName || t('ngo.events.checkAvailableFood') };
    case 'donation:accepted':
      return { title: t('ngo.events.acceptedTitle'), detail: payload?.foodName || t('ngo.events.claimedDetail') };
    case 'delivery:assigned':
      return { title: t('ngo.events.volunteerAssignedTitle'), detail: t('ngo.events.volunteerHeadingDetail') };
    case 'delivery:completed':
      return { title: t('ngo.events.deliveryCompletedTitle'), detail: t('ngo.events.deliveredToNgoDetail') };
    default:
      return { title: eventName, detail: '' };
  }
};

const Dashboard = () => {
  const dispatch = useDispatch();
  const socket = useSocket();
  const { t } = useTranslation();
  const { dashboard, dashboardStatus } = useSelector((state) => state.ngo);
  const [liveItems, setLiveItems] = useState([]);

  useEffect(() => {
    dispatch(fetchNgoDashboard());
  }, [dispatch]);

  useEffect(() => {
    api.get('/stats/activity')
      .then(({ data }) => {
        const events = data?.data?.events || [];
        const items = events.length > 0 ? events : (import.meta.env.DEV ? DEV_FALLBACK : []);
        setLiveItems(items);
      })
      .catch(() => {
        if (import.meta.env.DEV) setLiveItems(DEV_FALLBACK);
      });
  }, []);

  const profile = dashboard?.profile || {};
  const stats = dashboard?.stats || {};
  const recommendations = dashboard?.recommendations || [];
  const isLoading = dashboardStatus === 'loading' && !dashboard;

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card flex flex-col gap-4 overflow-hidden bg-hero-gradient px-6 py-7 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <Sparkles size={14} aria-hidden="true" /> {t('ngo.dashboard')}
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">
            {t('ngo.dashboardGreeting', { org: profile.organizationName || t('ngo.yourOrganisation') })}
          </h1>
        </div>
        <Link to="/ngo/available-food" className="btn-primary shrink-0">
          <Soup size={18} aria-hidden="true" />
          {t('ngo.availableFood')}
        </Link>
      </motion.div>

      {!profile.hasLocation && (
        <Alert variant="warning">
          {t('ngo.locationCta')}
          <Link to="/ngo/profile" className="ml-1 font-semibold underline underline-offset-2">{t('ngo.updateProfileLink')}</Link>
        </Alert>
      )}

      {isLoading ? (
        <SkeletonStatGrid count={4} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label={t('ngo.activeDeliveries')} value={stats.activeRequests} icon={ClipboardList} tone="primary" />
          <StatCard label={t('ngo.mealsDistributed')} value={stats.totalAccepted} icon={CheckCircle2} tone="accent" />
          <StatCard label={t('dashboard.completedDeliveries')} value={stats.delivered} icon={Truck} tone="success" />
          <StatCard label={t('profile.capacity')} value={profile.capacity} suffix=" meals" icon={Soup} tone="warning" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* AI Recommendations */}
        <div className="glass-card p-6 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
                <Sparkles size={18} className="text-primary" aria-hidden="true" /> {t('ngo.recommendedHeading')}
              </h2>
              <p className="text-sm text-secondary-500 dark:text-slate-400">
                {t('ngo.recommendedSub')}
              </p>
            </div>
            <Link to="/ngo/available-food" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline">
              {t('dashboard.viewAll')} <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {dashboardStatus === 'loading' && !dashboard ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-20 w-full" />)}
            </div>
          ) : !profile.hasLocation ? (
            <div className="grid place-items-center gap-3 rounded-xl border border-dashed border-secondary-200 px-6 py-12 text-center dark:border-white/10">
              <MapPin size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
              <p className="text-sm text-secondary-500 dark:text-slate-400">{t('ngo.noLocationRecs')}</p>
            </div>
          ) : recommendations.length === 0 ? (
            <div className="grid place-items-center gap-3 rounded-xl border border-dashed border-secondary-200 px-6 py-12 text-center dark:border-white/10">
              <Soup size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
              <p className="text-sm text-secondary-500 dark:text-slate-400">{t('ngo.noRecsNearby')}</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {recommendations.map((rec) => (
                <li key={rec.donation._id}>
                  <Link
                    to="/ngo/available-food"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-3.5 transition-colors hover:border-primary/40 hover:bg-primary/5 dark:border-white/10 dark:bg-white/[0.02] dark:hover:bg-white/[0.05]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{rec.bestMatch}</p>
                      <p className="truncate text-xs text-secondary-400 dark:text-slate-500">{rec.reason}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-secondary-200 px-2.5 py-1 text-xs font-semibold text-secondary-600 dark:border-white/10 dark:text-slate-300">
                        <Navigation size={12} aria-hidden="true" /> {rec.distanceKm} km
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-white">
                        <Sparkles size={12} aria-hidden="true" /> {rec.priorityScore}/100
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Live activity feed — pre-seeded with DB events, kept live by socket */}
        <LiveActivityFeed
          socket={socket}
          events={NGO_EVENTS}
          formatEvent={(eventName, payload) => formatNgoEvent(t, eventName, payload)}
          title={t('ngo.liveDonationsTitle')}
          maxVisible={8}
          initialItems={liveItems}
        />
      </div>
    </div>
  );
};

export default Dashboard;
