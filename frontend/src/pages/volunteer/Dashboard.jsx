import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Sparkles, ClipboardList, CheckCircle2, TrendingUp, Award, Navigation,
  Truck, CalendarClock, Bell, BellRing, ArrowRight,
} from 'lucide-react';
import StatCard from '../../components/dashboard/StatCard';
import { SkeletonStatGrid } from '../../components/common/SkeletonLoader';
import DeliveryCard from '../../components/volunteer/DeliveryCard';
import LiveActivityFeed from '../../components/common/LiveActivityFeed';
import { fetchVolunteerDashboard } from '../../store/slices/volunteerSlice';
import useSocket from '../../hooks/useSocket';

const VOLUNTEER_EVENTS = ['delivery:assigned', 'volunteer:location_update', 'donation:new'];

const formatVolunteerEvent = (eventName, payload) => {
  switch (eventName) {
    case 'delivery:assigned':
      return { title: 'New delivery assigned', detail: `Delivery ID: ${payload?.deliveryId || '—'}` };
    case 'volunteer:location_update':
      return { title: 'Location ping sent', detail: 'Your GPS position was updated' };
    case 'donation:new':
      return { title: 'New donation available', detail: payload?.foodName || 'Check the deliveries list' };
    default:
      return { title: eventName, detail: '' };
  }
};

const formatRelative = (date) => {
  if (!date) return '';
  const diffMs = Date.now() - new Date(date).getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
};

const EmptyState = ({ icon: Icon, label }) => (
  <div className="grid place-items-center gap-3 rounded-xl border border-dashed border-secondary-200 px-6 py-10 text-center dark:border-white/10">
    <Icon size={28} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
    <p className="text-sm text-secondary-500 dark:text-slate-400">{label}</p>
  </div>
);

const Dashboard = () => {
  const dispatch = useDispatch();
  const socket = useSocket();
  const { dashboard, dashboardStatus } = useSelector((state) => state.volunteer);

  useEffect(() => {
    dispatch(fetchVolunteerDashboard());
  }, [dispatch]);

  const profile = dashboard?.profile || {};
  const stats = dashboard?.stats || {};
  const activeDeliveries = dashboard?.activeDeliveries || [];
  const upcomingDeliveries = dashboard?.upcomingDeliveries || [];
  const recentNotifications = dashboard?.recentNotifications || [];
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
            <Sparkles size={14} aria-hidden="true" /> Volunteer Dashboard
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">
            {profile.name ? `Hey ${profile.name.split(' ')[0]}, ready to make a difference?` : 'Ready to make a difference?'}
          </h1>
          <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
            {profile.isAvailable
              ? "You're marked as available — new deliveries will come your way."
              : "You're marked as unavailable. Update your profile to start receiving deliveries."}
            {profile.vehicleType && <span className="capitalize"> · Riding by {profile.vehicleType.replace(/_/g, ' ')}</span>}
          </p>
        </div>
        <Link to="/volunteer/deliveries" className="btn-primary shrink-0">
          <Truck size={18} aria-hidden="true" />
          View Deliveries
        </Link>
      </motion.div>

      {isLoading ? (
        <SkeletonStatGrid count={5} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard label="Assigned Deliveries" value={stats.assignedDeliveries} icon={ClipboardList} tone="primary" />
          <StatCard label="Completed Deliveries" value={stats.completedDeliveries} icon={CheckCircle2} tone="success" />
          <StatCard label="Success Rate" value={stats.successRate} suffix="%" icon={TrendingUp} tone="accent" />
          <StatCard label="Volunteer Score" value={stats.volunteerScore} icon={Award} tone="warning" />
          <StatCard label="Total Distance Covered" value={stats.totalDistanceCoveredKm} suffix=" km" icon={Navigation} tone="primary" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
                <Truck size={18} className="text-primary" aria-hidden="true" /> Active Deliveries
              </h2>
              <Link to="/volunteer/deliveries" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                All deliveries <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            {isLoading ? (
              <div className="space-y-3">{Array.from({ length: 2 }).map((_, i) => <div key={i} className="skeleton h-44 w-full rounded-xl" />)}</div>
            ) : activeDeliveries.length === 0 ? (
              <EmptyState icon={Truck} label="No active deliveries right now — accept an upcoming one to get rolling." />
            ) : (
              <div className="space-y-4">
                {activeDeliveries.map((d) => <DeliveryCard key={d._id} delivery={d} />)}
              </div>
            )}
          </div>

          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
                <CalendarClock size={18} className="text-accent-600 dark:text-accent-300" aria-hidden="true" /> Upcoming Deliveries
              </h2>
            </div>
            {isLoading ? (
              <div className="space-y-3">{Array.from({ length: 1 }).map((_, i) => <div key={i} className="skeleton h-44 w-full rounded-xl" />)}</div>
            ) : upcomingDeliveries.length === 0 ? (
              <EmptyState icon={CalendarClock} label="Nothing waiting on you yet — newly assigned deliveries will show up here first." />
            ) : (
              <div className="space-y-4">
                {upcomingDeliveries.map((d) => <DeliveryCard key={d._id} delivery={d} />)}
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
              <Bell size={18} className="text-primary" aria-hidden="true" /> Recent Notifications
            </h2>
            <Link to="/volunteer/notifications" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
              View all <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <div className="glass-card space-y-2 p-4">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-14 w-full rounded-xl" />)
            ) : recentNotifications.length === 0 ? (
              <EmptyState icon={Bell} label="No notifications yet." />
            ) : (
              recentNotifications.map((n) => (
                <div
                  key={n._id}
                  className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 ${
                    n.isRead
                      ? 'border-secondary-200/60 bg-white/40 dark:border-white/5 dark:bg-white/[0.01]'
                      : 'border-primary/30 bg-primary/5 dark:border-primary/30 dark:bg-primary/10'
                  }`}
                >
                  {n.isRead ? <Bell size={14} className="mt-0.5 shrink-0 text-secondary-400 dark:text-slate-500" aria-hidden="true" /> : <BellRing size={14} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{n.title}</p>
                    <p className="truncate text-xs text-secondary-500 dark:text-slate-400">{n.message}</p>
                    <p className="mt-0.5 text-xs text-secondary-400 dark:text-slate-500">{formatRelative(n.createdAt)}</p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Live platform activity */}
          <LiveActivityFeed
            socket={socket}
            events={VOLUNTEER_EVENTS}
            formatEvent={formatVolunteerEvent}
            title="Live Activity"
            maxVisible={6}
          />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
