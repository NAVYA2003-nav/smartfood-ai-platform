import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Search, Soup, ChevronLeft, ChevronRight, RefreshCw, Clock } from 'lucide-react';
import StatusBadge from '../../components/dashboard/StatusBadge';
import PriorityBadge from '../../components/volunteer/PriorityBadge';
import { fetchDonationsMonitor } from '../../store/slices/adminSlice';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'ngo_assigned', label: 'NGO Assigned' },
  { value: 'volunteer_assigned', label: 'Volunteer Assigned' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'expired', label: 'Expired' },
];

const REFRESH_MS = 30000;

const Donations = () => {
  const dispatch = useDispatch();
  const { donations, donationsStatus } = useSelector((state) => state.admin);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [lastSync, setLastSync] = useState(null);

  const load = () => {
    dispatch(fetchDonationsMonitor({ page, limit: 12, search: search.trim() || undefined, status: status || undefined })).then(
      () => setLastSync(new Date())
    );
  };

  useEffect(() => {
    const handle = setTimeout(load, 350);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, search, status, page]);

  useEffect(() => {
    const interval = setInterval(load, REFRESH_MS);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, search, status, page]);

  const pagination = donations.pagination;
  const isLoading = donationsStatus === 'loading' && !donations.items.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <Soup size={14} aria-hidden="true" /> Donation Monitoring
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Live donation feed</h1>
          <p className="mt-2 max-w-2xl text-sm text-secondary-500 dark:text-slate-400">
            Every donation moving through the platform — who gave it, who's receiving it, who's delivering it, and how
            urgent it is. Refreshes automatically every 30 seconds.
          </p>
        </div>
        <button type="button" onClick={load} className="btn-secondary !px-4 !py-2 text-sm">
          <RefreshCw size={15} aria-hidden="true" /> Refresh
        </button>
      </div>

      <div className="glass-card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary-400" aria-hidden="true" />
          <input
            type="text"
            className="input-field !pl-10"
            placeholder="Search by food item…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select className="input-field !w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          {STATUS_FILTERS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        {lastSync && (
          <span className="inline-flex items-center gap-1.5 text-xs text-secondary-400 dark:text-slate-500">
            <Clock size={13} aria-hidden="true" /> Synced {lastSync.toLocaleTimeString()}
          </span>
        )}
      </div>

      <div className="glass-card overflow-hidden p-0">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-14 w-full" />)}
          </div>
        ) : donations.items.length === 0 ? (
          <div className="grid place-items-center gap-3 px-6 py-14 text-center">
            <Soup size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
            <p className="text-sm text-secondary-500 dark:text-slate-400">No donations match these filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-sm">
              <thead className="border-b border-secondary-200/70 text-xs font-semibold uppercase tracking-wider text-secondary-400 dark:border-white/10 dark:text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Food item</th>
                  <th className="px-5 py-3.5">Donor</th>
                  <th className="px-5 py-3.5">NGO</th>
                  <th className="px-5 py-3.5">Volunteer</th>
                  <th className="px-5 py-3.5">Quantity</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Priority</th>
                  <th className="px-5 py-3.5">ETA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-200/70 dark:divide-white/10">
                {donations.items.map((d) => (
                  <tr key={d.id} className="transition-colors hover:bg-primary/5">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-secondary-900 dark:text-white">{d.foodName}</p>
                      <p className="text-xs text-secondary-400 dark:text-slate-500">{d.estimatedMeals} meals · {d.category}</p>
                    </td>
                    <td className="px-5 py-3.5 text-secondary-600 dark:text-slate-300">{d.donor?.name || '—'}</td>
                    <td className="px-5 py-3.5 text-secondary-600 dark:text-slate-300">{d.ngo?.ngoProfile?.organizationName || d.ngo?.name || '—'}</td>
                    <td className="px-5 py-3.5 text-secondary-600 dark:text-slate-300">{d.volunteer?.name || '—'}</td>
                    <td className="px-5 py-3.5 text-secondary-600 dark:text-slate-300">{d.quantity?.value} {d.quantity?.unit}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={d.status} /></td>
                    <td className="px-5 py-3.5"><PriorityBadge priority={d.priority} /></td>
                    <td className="px-5 py-3.5 text-secondary-600 dark:text-slate-300">{d.etaMinutes ? `${d.etaMinutes} min` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between gap-4 border-t border-secondary-200/70 px-5 py-3.5 dark:border-white/10">
            <p className="text-xs text-secondary-400 dark:text-slate-500">
              Page {pagination.page} of {pagination.totalPages} · {pagination.total} donations
            </p>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="grid h-8 w-8 place-items-center rounded-lg border border-secondary-200 text-secondary-500 disabled:opacity-40 dark:border-white/10 dark:text-slate-400">
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)} className="grid h-8 w-8 place-items-center rounded-lg border border-secondary-200 text-secondary-500 disabled:opacity-40 dark:border-white/10 dark:text-slate-400">
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Donations;
