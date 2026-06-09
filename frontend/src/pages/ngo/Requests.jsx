import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ClipboardList, ChevronLeft, ChevronRight, ArrowRight, Soup } from 'lucide-react';
import StatusBadge from '../../components/dashboard/StatusBadge';
import { fetchRequests } from '../../store/slices/ngoSlice';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'ngo_assigned', label: 'Accepted' },
  { value: 'volunteer_assigned', label: 'Volunteer Assigned' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'expired', label: 'Expired' },
];

const formatDate = (date) =>
  new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const Requests = () => {
  const dispatch = useDispatch();
  const { items, pagination } = useSelector((state) => state.ngo.requests);
  const requestsStatus = useSelector((state) => state.ngo.requestsStatus);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    dispatch(fetchRequests({ page, limit: 8, status: statusFilter || undefined }));
  }, [dispatch, page, statusFilter]);

  const isLoading = requestsStatus === 'loading';

  return (
    <div className="space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <ClipboardList size={14} aria-hidden="true" /> Requests
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Donations you've accepted</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          Track every accepted donation through its full audit trail — pending → accepted → volunteer assigned → picked up → in transit → delivered.
        </p>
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
              {statusFilter ? 'No requests match this filter yet.' : "You haven't accepted any donations yet."}
            </p>
            <Link to="/ngo/available-food" className="btn-primary !px-5 !py-2.5 text-sm">
              <Soup size={16} aria-hidden="true" /> Browse available food
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((request) => (
              <li key={request._id}>
                <Link
                  to={`/ngo/requests/${request._id}`}
                  className="flex flex-col gap-3 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-4 transition-colors hover:border-primary/40 hover:bg-primary/5 dark:border-white/10 dark:bg-white/[0.02] dark:hover:bg-white/[0.05] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{request.foodName}</p>
                    <p className="mt-0.5 text-xs text-secondary-400 dark:text-slate-500">
                      {request.quantity?.value} {request.quantity?.unit} · ~{request.estimatedMeals} meals · from{' '}
                      {request.donor?.donorProfile?.organizationName || request.donor?.name} · {formatDate(request.updatedAt)}
                    </p>
                    {request.assignedVolunteer && (
                      <p className="mt-0.5 truncate text-xs text-secondary-400 dark:text-slate-500">
                        Volunteer: {request.assignedVolunteer.name}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <StatusBadge status={request.status} />
                    <ArrowRight size={16} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={pagination.page <= 1}
            className="btn-secondary !px-4 !py-2 text-sm disabled:opacity-40"
          >
            <ChevronLeft size={16} aria-hidden="true" /> Previous
          </button>
          <p className="text-sm text-secondary-500 dark:text-slate-400">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} requests
          </p>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
            disabled={pagination.page >= pagination.totalPages}
            className="btn-secondary !px-4 !py-2 text-sm disabled:opacity-40"
          >
            Next <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};

export default Requests;
