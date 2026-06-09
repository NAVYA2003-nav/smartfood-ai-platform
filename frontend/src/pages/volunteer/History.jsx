import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { History as HistoryIcon, ChevronLeft, ChevronRight, Soup, MapPin, Building2, Star, Navigation, CalendarCheck } from 'lucide-react';
import StageBadge from '../../components/volunteer/StageBadge';
import { fetchHistory } from '../../store/slices/volunteerSlice';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
];

const formatDate = (date) =>
  date ? new Date(date).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

const formatQuantity = (foodItem) => {
  if (!foodItem?.quantity?.value) return null;
  return `${foodItem.quantity.value} ${foodItem.quantity.unit || ''}`.trim();
};

/**
 * Completed/cancelled deliveries — the audit trail for past work, plus the
 * NGO's post-delivery rating + feedback wherever one was left (the Ratings
 * System half of this module: "show Average Rating + Total Reviews" lives on
 * the Dashboard hero/StatCard; this is the per-delivery record of those scores).
 */
const HistoryPage = () => {
  const dispatch = useDispatch();
  const { history, historyStatus } = useSelector((state) => state.volunteer);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);

  const handleFilterChange = (key) => {
    setFilter(key);
    setPage(1);
  };

  useEffect(() => {
    const params = { page, limit: 10 };
    if (filter !== 'all') params.status = filter;
    dispatch(fetchHistory(params));
  }, [dispatch, filter, page]);

  const items = history.items;
  const { pagination } = history;
  const isLoading = historyStatus === 'loading' && !items.length;

  return (
    <div className="space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <HistoryIcon size={14} aria-hidden="true" /> History
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Your delivery record</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          Every delivery you've completed or had cancelled, with the rating and feedback NGOs left along the way.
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
        <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-40 w-full rounded-xl" />)}</div>
      ) : items.length === 0 ? (
        <div className="glass-card grid place-items-center gap-3 px-6 py-16 text-center">
          <HistoryIcon size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
          <p className="text-sm text-secondary-500 dark:text-slate-400">
            {filter === 'all' ? "You haven't completed any deliveries yet." : `No ${filter} deliveries on record.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((d) => {
            const quantity = formatQuantity(d.foodItem);
            return (
              <div key={d._id} className="glass-card flex flex-col gap-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-white">
                      <Soup size={20} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-secondary-900 dark:text-white">{d.foodItem?.foodName || 'Delivery'}</p>
                      <p className="truncate text-xs text-secondary-400 dark:text-slate-500">
                        {[quantity, d.foodItem?.estimatedMeals ? `~${d.foodItem.estimatedMeals} meals` : null].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <StageBadge stage={d.stage} label={d.stageLabel} />
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary-400 dark:text-slate-500">
                      <CalendarCheck size={12} aria-hidden="true" /> {formatDate(d.completedAt)}
                    </span>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex items-start gap-2.5 rounded-xl border border-secondary-200/70 bg-white/40 px-3.5 py-3 dark:border-white/10 dark:bg-white/[0.02]">
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><MapPin size={14} aria-hidden="true" /></span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">Donor</p>
                      <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{d.donor?.name || '—'}</p>
                      <p className="truncate text-xs text-secondary-500 dark:text-slate-400">{d.pickupAddress || 'Address not set'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 rounded-xl border border-secondary-200/70 bg-white/40 px-3.5 py-3 dark:border-white/10 dark:bg-white/[0.02]">
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent-600 dark:text-accent-300"><Building2 size={14} aria-hidden="true" /></span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">NGO</p>
                      <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{d.ngo?.name || '—'}</p>
                      <p className="truncate text-xs text-secondary-500 dark:text-slate-400">{d.dropAddress || 'Address not set'}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-secondary-200 px-2.5 py-1 font-semibold text-secondary-600 dark:border-white/10 dark:text-slate-300">
                    <Navigation size={12} aria-hidden="true" /> {d.distanceKm} km
                  </span>
                  {d.rating ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-2.5 py-1 font-semibold text-warning">
                      <Star size={12} className="fill-current" aria-hidden="true" /> {d.rating.score}/5
                      {d.rating.feedback && <span className="font-normal opacity-80">— "{d.rating.feedback}"</span>}
                    </span>
                  ) : d.stage === 'delivered' ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-secondary-200 px-2.5 py-1 font-medium text-secondary-400 dark:border-white/10 dark:text-slate-500">
                      <Star size={12} aria-hidden="true" /> Awaiting NGO rating
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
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

export default HistoryPage;
