import { useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Soup, Utensils, Sparkles, Activity, ArrowRight, Plus } from 'lucide-react';
import StatCard from '../../components/dashboard/StatCard';
import StatusBadge from '../../components/dashboard/StatusBadge';
import { SkeletonStatGrid } from '../../components/common/SkeletonLoader';
import LiveActivityFeed from '../../components/common/LiveActivityFeed';
import { fetchMyDonations } from '../../store/slices/donationSlice';
import useSocket from '../../hooks/useSocket';

const formatDate = (date) => new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

const DONOR_EVENTS = ['donation:new', 'delivery:assigned', 'delivery:completed'];

const formatDonorEvent = (eventName, payload) => {
  switch (eventName) {
    case 'donation:new':
      return { title: 'New donation posted', detail: payload?.foodName || 'A donation is live' };
    case 'delivery:assigned':
      return { title: 'Delivery assigned', detail: 'A volunteer is on the way' };
    case 'delivery:completed':
      return { title: 'Delivery completed', detail: 'Donation reached the NGO' };
    default:
      return { title: eventName, detail: '' };
  }
};

const Dashboard = () => {
  const dispatch = useDispatch();
  const socket = useSocket();
  const { user } = useSelector((state) => state.auth);
  const { items, status } = useSelector((state) => state.donations);

  const loadDonations = useCallback(() => {
    dispatch(fetchMyDonations({ page: 1, limit: 5 }));
  }, [dispatch]);

  useEffect(() => { loadDonations(); }, [loadDonations]);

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
            <Sparkles size={14} aria-hidden="true" /> Donor Dashboard
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">
            Every plate you share saves a life. Ready to give again?
          </h1>
        </div>
        <Link to="/donor/donate" className="btn-primary shrink-0">
          <Plus size={18} aria-hidden="true" />
          Donate Food
        </Link>
      </motion.div>

      {status === 'loading' && !items.length ? (
        <SkeletonStatGrid count={4} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Total Donations" value={profile.totalDonations} icon={Soup} tone="primary" />
          <StatCard label="Meals Saved" value={profile.mealsSaved} icon={Utensils} tone="accent" />
          <StatCard label="Impact Score" value={profile.impactScore} icon={Sparkles} tone="success" />
          <StatCard label="Active Donations" value={activeCount} icon={Activity} tone="warning" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent donations */}
        <div className="glass-card p-6 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-secondary-900 dark:text-white">Recent donations</h2>
            <Link to="/donor/donations" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
              View all <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {status === 'loading' && !items.length ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-16 w-full" />)}
            </div>
          ) : items.length === 0 ? (
            <div className="grid place-items-center gap-3 rounded-xl border border-dashed border-secondary-200 px-6 py-12 text-center dark:border-white/10">
              <Soup size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
              <p className="text-sm text-secondary-500 dark:text-slate-400">You haven't made any donations yet.</p>
              <Link to="/donor/donate" className="btn-primary !px-5 !py-2.5 text-sm">
                <Plus size={16} aria-hidden="true" /> Make your first donation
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

        {/* Live platform activity */}
        <LiveActivityFeed
          socket={socket}
          events={DONOR_EVENTS}
          formatEvent={formatDonorEvent}
          title="Platform Activity"
          maxVisible={8}
        />
      </div>
    </div>
  );
};

export default Dashboard;
