import { useEffect, useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Soup, Utensils, Sparkles, Activity, ArrowRight, Plus, Heart, Building2 } from 'lucide-react';
import StatCard from '../../components/dashboard/StatCard';
import StatusBadge from '../../components/dashboard/StatusBadge';
import { SkeletonStatGrid } from '../../components/common/SkeletonLoader';
import LiveActivityFeed from '../../components/common/LiveActivityFeed';
import { fetchMyDonations } from '../../store/slices/donationSlice';
import { fetchFavoriteNgos } from '../../store/slices/favoriteSlice';
import useSocket from '../../hooks/useSocket';
import api from '../../services/api';

const formatDate = (date) => new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

const DONOR_EVENTS = ['donation:new', 'delivery:assigned', 'delivery:completed', 'donation:accepted'];

const DEV_FALLBACK = [
  { id: 'dev-1', eventName: 'donation:new',       title: 'New donation posted',    detail: 'Biryani · ~120 meals',               timestamp: new Date(Date.now() - 4 * 60 * 1000) },
  { id: 'dev-2', eventName: 'delivery:assigned',  title: 'Volunteer assigned',     detail: 'Priya heading to pick up Chapati',    timestamp: new Date(Date.now() - 10 * 60 * 1000) },
  { id: 'dev-3', eventName: 'delivery:completed', title: 'Delivery completed',     detail: 'Dal Makhani delivered to Hope NGO',   timestamp: new Date(Date.now() - 20 * 60 * 1000) },
  { id: 'dev-4', eventName: 'donation:accepted',  title: 'NGO accepted donation',  detail: 'Asha Foundation claimed Poha',        timestamp: new Date(Date.now() - 32 * 60 * 1000) },
  { id: 'dev-5', eventName: 'donation:new',       title: 'New donation posted',    detail: 'Veg Pulao · ~60 meals',               timestamp: new Date(Date.now() - 45 * 60 * 1000) },
];

const formatDonorEvent = (eventName, payload, t) => {
  switch (eventName) {
    case 'donation:new':
      return { title: t('donorDashboardPage.events.newDonation.title'), detail: payload?.foodName || t('donorDashboardPage.events.newDonation.detail') };
    case 'donation:accepted':
      return { title: t('donorDashboardPage.events.donationAccepted.title'), detail: payload?.foodName || t('donorDashboardPage.events.donationAccepted.detail') };
    case 'delivery:assigned':
      return { title: t('donorDashboardPage.events.deliveryAssigned.title'), detail: t('donorDashboardPage.events.deliveryAssigned.detail') };
    case 'delivery:completed':
      return { title: t('donorDashboardPage.events.deliveryCompleted.title'), detail: t('donorDashboardPage.events.deliveryCompleted.detail') };
    default:
      return { title: eventName, detail: '' };
  }
};

const Dashboard = () => {
  const dispatch = useDispatch();
  const socket = useSocket();
  const { t } = useTranslation();
  const { user } = useSelector((state) => state.auth);
  const { items, status } = useSelector((state) => state.donations);
  const { items: favoriteNgos } = useSelector((state) => state.favorites);
  const [activityItems, setActivityItems] = useState([]);

  const loadDonations = useCallback(() => {
    dispatch(fetchMyDonations({ page: 1, limit: 5 }));
  }, [dispatch]);

  useEffect(() => { loadDonations(); }, [loadDonations]);
  useEffect(() => { dispatch(fetchFavoriteNgos()); }, [dispatch]);

  useEffect(() => {
    api.get('/stats/activity')
      .then(({ data }) => {
        const events = data?.data?.events || [];
        const items = events.length > 0 ? events : (import.meta.env.DEV ? DEV_FALLBACK : []);
        setActivityItems(items);
      })
      .catch(() => {
        if (import.meta.env.DEV) setActivityItems(DEV_FALLBACK);
      });
  }, []);

  const profile = user?.donorProfile || {};
  const activeCount = items.filter((d) => !['delivered', 'cancelled', 'expired'].includes(d.status)).length;

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card flex flex-col gap-4 overflow-hidden bg-hero-gradient px-6 py-7 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <Sparkles size={14} aria-hidden="true" /> {t('donor.profile')}
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">
            {t('donorDashboardPage.heroHeadline')}
          </h1>
        </div>
        <Link to="/donor/donate" className="btn-primary shrink-0">
          <Plus size={18} aria-hidden="true" />
          {t('donor.donateFoodBtn')}
        </Link>
      </motion.div>

      {status === 'loading' && !items.length ? (
        <SkeletonStatGrid count={4} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label={t('dashboard.totalDonations')} value={profile.totalDonations} icon={Soup} tone="primary" />
          <StatCard label={t('dashboard.mealsServed')} value={profile.mealsSaved} icon={Utensils} tone="accent" />
          <StatCard label={t('dashboard.impactScore')} value={profile.impactScore} icon={Sparkles} tone="success" />
          <StatCard label={t('dashboard.activeDonations')} value={activeCount} icon={Activity} tone="warning" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent donations */}
        <div className="glass-card p-6 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-secondary-900 dark:text-white">{t('donorDashboardPage.recentDonations')}</h2>
            <Link to="/donor/donations" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
              {t('dashboard.viewAll')} <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {status === 'loading' && !items.length ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-16 w-full" />)}
            </div>
          ) : items.length === 0 ? (
            <div className="grid place-items-center gap-3 rounded-xl border border-dashed border-secondary-200 px-6 py-12 text-center dark:border-white/10">
              <Soup size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
              <p className="text-sm text-secondary-500 dark:text-slate-400">{t('donation.noDonations')}</p>
              <Link to="/donor/donate" className="btn-primary !px-5 !py-2.5 text-sm">
                <Plus size={16} aria-hidden="true" /> {t('donation.noDonationsHint')}
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((donation) => (
                <li key={donation._id}>
                  <Link
                    to={`/donor/donations/${donation._id}`}
                    className="flex items-center justify-between gap-4 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-3.5 transition-colors hover:border-primary/40 hover:bg-primary/5 dark:border-white/10 dark:bg-white/[0.02] dark:hover:bg-white/[0.05]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{donation.foodName}</p>
                      <p className="text-xs text-secondary-400 dark:text-slate-500">
                        {donation.quantity?.value} {donation.quantity?.unit} · {formatDate(donation.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={donation.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Platform activity — pre-seeded with DB events, kept live by socket */}
        <LiveActivityFeed
          socket={socket}
          events={DONOR_EVENTS}
          formatEvent={(name, payload) => formatDonorEvent(name, payload, t)}
          title={t('donorDashboardPage.platformActivity')}
          maxVisible={8}
          initialItems={activityItems}
        />
      </div>

      {/* Favorite NGOs — quick access */}
      <div className="glass-card p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="inline-flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
            <Heart size={18} className="text-danger" aria-hidden="true" /> {t('donorDashboardPage.favoriteNgos')}
          </h2>
          <Link to="/donor/ngos" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
            {t('donorDashboardPage.findNgos')} <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
        {favoriteNgos.length === 0 ? (
          <div className="grid place-items-center gap-2 rounded-xl border border-dashed border-secondary-200 px-6 py-8 text-center dark:border-white/10">
            <Building2 size={26} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
            <p className="text-sm text-secondary-500 dark:text-slate-400">{t('donorDashboardPage.noFavoritesYet')}</p>
          </div>
        ) : (
          <ul className="flex gap-3 overflow-x-auto pb-1">
            {favoriteNgos.map((ngo) => (
              <li key={ngo._id} className="flex min-w-[200px] shrink-0 items-center gap-3 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.02]">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-xs font-bold text-white">
                  {(ngo.ngoProfile?.organizationName || ngo.name)?.charAt(0)?.toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{ngo.ngoProfile?.organizationName || ngo.name}</p>
                  <p className="truncate text-xs text-secondary-400 dark:text-slate-500">{ngo.location?.city || ngo.location?.address}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
