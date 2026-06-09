import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Sparkles, ClipboardList, CheckCircle2, Truck, Soup, ArrowRight, MapPin, Navigation } from 'lucide-react';
import StatCard from '../../components/dashboard/StatCard';
import { SkeletonStatGrid } from '../../components/common/SkeletonLoader';
import Alert from '../../components/common/Alert';
import LiveActivityFeed from '../../components/common/LiveActivityFeed';
import { fetchNgoDashboard } from '../../store/slices/ngoSlice';
import useSocket from '../../hooks/useSocket';

const NGO_EVENTS = ['donation:new', 'delivery:assigned', 'delivery:completed'];

const formatNgoEvent = (eventName, payload) => {
  switch (eventName) {
    case 'donation:new':
      return { title: 'New food donation available', detail: payload?.foodName || 'Check available food list' };
    case 'delivery:assigned':
      return { title: 'Delivery in progress', detail: 'A volunteer is heading to pickup location' };
    case 'delivery:completed':
      return { title: 'Delivery completed', detail: 'Food has been delivered to an NGO' };
    default:
      return { title: eventName, detail: '' };
  }
};

const Dashboard = () => {
  const dispatch = useDispatch();
  const socket = useSocket();
  const { dashboard, dashboardStatus } = useSelector((state) => state.ngo);

  useEffect(() => {
    dispatch(fetchNgoDashboard());
  }, [dispatch]);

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
            <Sparkles size={14} aria-hidden="true" /> NGO Dashboard
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">
            {profile.organizationName || 'Your organisation'} — here's what needs you today.
          </h1>
        </div>
        <Link to="/ngo/available-food" className="btn-primary shrink-0">
          <Soup size={18} aria-hidden="true" />
          Browse Available Food
        </Link>
      </motion.div>

      {!profile.hasLocation && (
        <Alert variant="warning">
          Set your NGO's real location in your profile to unlock location-based matching, AI recommendations and the volunteer finder.
          <Link to="/ngo/profile" className="ml-1 font-semibold underline underline-offset-2">Update profile</Link>
        </Alert>
      )}

      {isLoading ? (
        <SkeletonStatGrid count={4} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard label="Active Requests" value={stats.activeRequests} icon={ClipboardList} tone="primary" />
          <StatCard label="Total Accepted" value={stats.totalAccepted} icon={CheckCircle2} tone="accent" />
          <StatCard label="Delivered" value={stats.delivered} icon={Truck} tone="success" />
          <StatCard label="Daily Capacity" value={profile.capacity} suffix=" meals" icon={Soup} tone="warning" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* AI Recommendations */}
        <div className="glass-card p-6 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
                <Sparkles size={18} className="text-primary" aria-hidden="true" /> Recommended for your NGO
              </h2>
              <p className="text-sm text-secondary-500 dark:text-slate-400">
                Ranked by our AI engine — real distance, expiry urgency, food quantity, your demand &amp; volunteer availability.
              </p>
            </div>
            <Link to="/ngo/available-food" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline">
              Browse all <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {dashboardStatus === 'loading' && !dashboard ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-20 w-full" />)}
            </div>
          ) : !profile.hasLocation ? (
            <div className="grid place-items-center gap-3 rounded-xl border border-dashed border-secondary-200 px-6 py-12 text-center dark:border-white/10">
              <MapPin size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
              <p className="text-sm text-secondary-500 dark:text-slate-400">Add your NGO's location to start receiving AI-matched recommendations.</p>
            </div>
          ) : recommendations.length === 0 ? (
            <div className="grid place-items-center gap-3 rounded-xl border border-dashed border-secondary-200 px-6 py-12 text-center dark:border-white/10">
              <Soup size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
              <p className="text-sm text-secondary-500 dark:text-slate-400">No pending donations near you right now — check back soon.</p>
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

        {/* Live activity feed */}
        <LiveActivityFeed
          socket={socket}
          events={NGO_EVENTS}
          formatEvent={formatNgoEvent}
          title="Live Donations"
          maxVisible={8}
        />
      </div>
    </div>
  );
};

export default Dashboard;
