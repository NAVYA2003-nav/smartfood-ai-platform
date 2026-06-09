import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Soup, Plus, ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import StatusBadge from '../../components/dashboard/StatusBadge';
import { fetchMyDonations } from '../../store/slices/donationSlice';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'ngo_assigned', label: 'NGO Assigned' },
  { value: 'volunteer_assigned', label: 'Volunteer Assigned' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'expired', label: 'Expired' },
];

const formatDate = (date) =>
  new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const MyDonations = () => {
  const dispatch = useDispatch();
  const { items, pagination, status } = useSelector((state) => state.donations);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    dispatch(fetchMyDonations({ page, limit: 8, status: statusFilter || undefined }));
  }, [dispatch, page, statusFilter]);

  const isLoading = status === 'loading';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">My Donations</h1>
          <p className="mt-1 text-sm text-secondary-500 dark:text-slate-400">Track every donation you've made, from submission to delivery.</p>
        </div>
        <Link to="/donor/donate" className="btn-primary shrink-0">
          <Plus size={18} aria-hidden="true" /> Donate Food
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => { setStatusFilter(filter.value); setPage(1); }}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              statusFilter === filter.value
                ? 'border-primary bg-primary text-white'
                : 'border-secondary-200 bg-white/50 text-secondary-500 hover:border-primary/40 hover:text-primary dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-400'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="glass-card p-6">
        {isLoading && !items.length ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-20 w-full" />)}
          </div>
        ) : items.length === 0 ? (
          <div className="grid place-items-center gap-3 rounded-xl border border-dashed border-secondary-200 px-6 py-14 text-center dark:border-white/10">
            <Soup size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
            <p className="text-sm text-secondary-500 dark:text-slate-400">
              {statusFilter ? 'No donations match this filter yet.' : "You haven't made any donations yet."}
            </p>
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
                  className="flex flex-col gap-3 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-4 transition-colors hover:border-primary/40 hover:bg-primary/5 dark:border-white/10 dark:bg-white/[0.02] dark:hover:bg-white/[0.05] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{donation.foodName}</p>
                    <p className="mt-0.5 text-xs text-secondary-400 dark:text-slate-500">
                      {donation.quantity?.value} {donation.quantity?.unit} · {donation.category?.replace('_', ' ')} · Submitted {formatDate(donation.createdAt)}
                    </p>
                    {donation.pickupLocation?.address && (
                      <p className="mt-0.5 truncate text-xs text-secondary-400 dark:text-slate-500">{donation.pickupLocation.address}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <StatusBadge status={donation.status} />
                    <ArrowRight size={16} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {pagination.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between border-t border-secondary-200/70 pt-4 dark:border-white/10">
            <p className="text-xs text-secondary-400 dark:text-slate-500">
              Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="btn-secondary !px-3 !py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                className="btn-secondary !px-3 !py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyDonations;
