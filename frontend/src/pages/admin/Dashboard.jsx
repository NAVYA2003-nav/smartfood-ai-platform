import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Users, Building2, HandHeart, Soup, Truck, Utensils, Recycle, Percent, ShieldCheck } from 'lucide-react';
import StatCard from '../../components/dashboard/StatCard';
import { SkeletonStatGrid } from '../../components/common/SkeletonLoader';
import { fetchOverview } from '../../store/slices/adminSlice';

const Dashboard = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { overview, overviewStatus } = useSelector((state) => state.admin);

  useEffect(() => {
    dispatch(fetchOverview());
  }, [dispatch]);

  const cards = overview
    ? [
        { label: 'Total Users', value: overview.totalUsers, icon: Users, tone: 'primary' },
        { label: 'Active NGOs', value: overview.activeNgos, icon: Building2, tone: 'accent' },
        { label: 'Active Volunteers', value: overview.activeVolunteers, icon: HandHeart, tone: 'success' },
        { label: 'Active Donations', value: overview.activeDonations, icon: Soup, tone: 'warning' },
        { label: 'Deliveries Today', value: overview.deliveriesToday, icon: Truck, tone: 'primary' },
        { label: 'Meals Saved', value: overview.mealsSaved, icon: Utensils, tone: 'accent' },
        { label: 'Waste Reduced', value: overview.wasteReducedKg, suffix: ' kg', icon: Recycle, tone: 'success' },
        { label: 'Success Rate', value: overview.successRate, suffix: '%', icon: Percent, tone: 'warning' },
      ]
    : [];

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card flex flex-col gap-4 overflow-hidden bg-hero-gradient px-6 py-7 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <ShieldCheck size={14} aria-hidden="true" /> Operations Overview
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">
            Welcome back, {user?.name?.split(' ')[0] || 'Admin'}. Here's the platform at a glance.
          </h1>
          <p className="mt-1 text-sm text-secondary-500 dark:text-slate-400">
            Live figures pulled directly from the database — refresh anytime to see the latest activity.
          </p>
        </div>
      </motion.div>

      {overviewStatus === 'loading' && !overview ? (
        <SkeletonStatGrid count={8} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {cards.map((card) => (
            <StatCard key={card.label} {...card} />
          ))}
        </div>
      )}

      <div className="glass-card grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <h2 className="text-lg font-bold text-secondary-900 dark:text-white">Operations Center</h2>
          <p className="mt-1 text-sm text-secondary-500 dark:text-slate-400">
            Use the sidebar to manage users, NGOs and volunteers, monitor live donations and deliveries, track the
            fleet on the live map, review AI-driven analytics, export reports, audit every admin action and watch
            system health — all from one place.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
