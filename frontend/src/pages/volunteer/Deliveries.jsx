import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Truck, ChevronLeft, ChevronRight } from 'lucide-react';
import DeliveryCard from '../../components/volunteer/DeliveryCard';
import { fetchDeliveries } from '../../store/slices/volunteerSlice';

const FILTERS = [
  { key: 'active', label: 'Active' },
  { key: 'all', label: 'All' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'on_the_way', label: 'In Transit' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
];

const Deliveries = () => {
  const dispatch = useDispatch();
  const { deliveries, deliveriesStatus } = useSelector((state) => state.volunteer);
  const [filter, setFilter] = useState('active');
  const [page, setPage] = useState(1);

  const handleFilterChange = (key) => {
    setFilter(key);
    setPage(1);
  };

  useEffect(() => {
    const params = { page, limit: 10 };
    if (filter !== 'all') params.status = filter;
    dispatch(fetchDeliveries(params));
  }, [dispatch, filter, page]);

  const items = deliveries.items;
  const { pagination } = deliveries;
  const isLoading = deliveriesStatus === 'loading' && !items.length;

  return (
    <div className="space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <Truck size={14} aria-hidden="true" /> Deliveries
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Your delivery queue</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          Real assignments from NGOs near you — accept them, drive the lifecycle forward, and track your route live.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => handleFilterChange(key)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
              filter === key
                ? 'border-primary bg-primary text-white shadow-glow'
                : 'border-secondary-200 text-secondary-600 hover:border-primary/40 hover:text-primary dark:border-white/10 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-52 w-full rounded-xl" />)}</div>
      ) : items.length === 0 ? (
        <div className="glass-card grid place-items-center gap-3 px-6 py-16 text-center">
          <Truck size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
          <p className="text-sm text-secondary-500 dark:text-slate-400">
            {filter === 'all' ? "You haven't been assigned any deliveries yet." : `No deliveries in "${FILTERS.find((f) => f.key === filter)?.label}" right now.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((delivery) => <DeliveryCard key={delivery._id} delivery={delivery} />)}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-secondary-200/70 pt-4 dark:border-white/10">
          <p className="text-xs text-secondary-400 dark:text-slate-500">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
          </p>
          <div className="flex gap-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="btn-secondary !px-3 !py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40">
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))} className="btn-secondary !px-3 !py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40">
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Deliveries;
