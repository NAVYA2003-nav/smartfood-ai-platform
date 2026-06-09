import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import { Truck, ChevronLeft, ChevronRight, RefreshCw, Radio, MapPin, Clock } from 'lucide-react';
import { fetchDeliveriesMonitor, applyLiveDeliveryLocation } from '../../store/slices/adminSlice';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

// Raw Delivery.status vocabulary (distinct from the volunteer-side `stage` labels)
const STATUS_META = {
  assigned: { label: 'Assigned', className: 'bg-secondary-200/60 text-secondary-500 border-secondary-300 dark:bg-white/5 dark:text-slate-400 dark:border-white/10' },
  picked_up: { label: 'Picked Up', className: 'bg-accent/10 text-accent-600 dark:text-accent-300 border-accent/30' },
  on_the_way: { label: 'On the Way', className: 'bg-warning/10 text-warning border-warning/30' },
  delivered: { label: 'Delivered', className: 'bg-success/10 text-success border-success/30' },
  cancelled: { label: 'Cancelled', className: 'bg-danger/10 text-danger border-danger/30' },
};

const STATUS_FILTERS = [
  { value: '', label: 'All deliveries' },
  { value: 'active', label: 'Active only' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'on_the_way', label: 'On the Way' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const ACTIVE_STATUSES = ['assigned', 'picked_up', 'on_the_way'];

const StatusPill = ({ status }) => {
  const meta = STATUS_META[status] || STATUS_META.assigned;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${meta.className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {meta.label}
    </span>
  );
};

const hasRealLocation = (location) =>
  Array.isArray(location?.coordinates) && location.coordinates.length === 2 && location.coordinates.some((c) => c !== 0);

const formatTime = (date) => (date ? new Date(date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '—');

const Deliveries = () => {
  const dispatch = useDispatch();
  const { deliveries, deliveriesStatus } = useSelector((state) => state.admin);

  const [status, setStatus] = useState('active');
  const [page, setPage] = useState(1);
  const [lastSync, setLastSync] = useState(null);
  const [liveCount, setLiveCount] = useState(0);

  const load = () => {
    dispatch(fetchDeliveriesMonitor({ page, limit: 12, status: status || undefined })).then(() => setLastSync(new Date()));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, status, page]);

  // Real-time GPS — every connected client receives `volunteer:location_update`
  // broadcasts (the same global event Navigation.jsx and the live map subscribe
  // to), so this view stays in sync without polling for movement.
  useEffect(() => {
    const socket = io(SOCKET_URL, { withCredentials: true });
    const handleLocation = (payload) => {
      if (!payload?.deliveryId) return;
      dispatch(applyLiveDeliveryLocation(payload));
      setLiveCount((c) => c + 1);
    };
    socket.on('volunteer:location_update', handleLocation);
    return () => {
      socket.off('volunteer:location_update', handleLocation);
      socket.disconnect();
    };
  }, [dispatch]);

  const pagination = deliveries.pagination;
  const isLoading = deliveriesStatus === 'loading' && !deliveries.items.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <Truck size={14} aria-hidden="true" /> Delivery Monitoring
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Active deliveries &amp; routes</h1>
          <p className="mt-2 max-w-2xl text-sm text-secondary-500 dark:text-slate-400">
            Routes, volunteer GPS positions and live status — positions update instantly over Socket.io as volunteers broadcast their location.
          </p>
        </div>
        <button type="button" onClick={load} className="btn-secondary !px-4 !py-2 text-sm">
          <RefreshCw size={15} aria-hidden="true" /> Refresh
        </button>
      </div>

      <div className="glass-card flex flex-wrap items-center gap-3 p-4">
        <select className="input-field !w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          {STATUS_FILTERS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
          <Radio size={13} aria-hidden="true" /> Live · {liveCount} GPS update{liveCount === 1 ? '' : 's'} received
        </span>
        {lastSync && (
          <span className="inline-flex items-center gap-1.5 text-xs text-secondary-400 dark:text-slate-500">
            <Clock size={13} aria-hidden="true" /> Synced {lastSync.toLocaleTimeString()}
          </span>
        )}
      </div>

      <div className="glass-card overflow-hidden p-0">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-20 w-full" />)}
          </div>
        ) : deliveries.items.length === 0 ? (
          <div className="grid place-items-center gap-3 px-6 py-14 text-center">
            <Truck size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
            <p className="text-sm text-secondary-500 dark:text-slate-400">No deliveries match this filter.</p>
          </div>
        ) : (
          <ul className="divide-y divide-secondary-200/70 dark:divide-white/10">
            {deliveries.items.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-4 px-5 py-4 transition-colors hover:bg-primary/5">
                <div className="min-w-[12rem] flex-1">
                  <p className="font-semibold text-secondary-900 dark:text-white">{d.donation?.foodName || 'Delivery'}</p>
                  <p className="text-xs text-secondary-400 dark:text-slate-500">
                    {d.donor?.name || '—'} → {d.ngo?.ngoProfile?.organizationName || d.ngo?.name || '—'}
                  </p>
                </div>
                <div className="min-w-[10rem]">
                  <p className="text-xs uppercase tracking-wide text-secondary-400 dark:text-slate-500">Volunteer</p>
                  <p className="text-sm font-semibold text-secondary-700 dark:text-slate-200">{d.volunteer?.name || 'Unassigned'}</p>
                </div>
                <div className="min-w-[8rem]">
                  <p className="text-xs uppercase tracking-wide text-secondary-400 dark:text-slate-500">Status</p>
                  <StatusPill status={d.status} />
                </div>
                <div className="min-w-[9rem]">
                  <p className="text-xs uppercase tracking-wide text-secondary-400 dark:text-slate-500">Route</p>
                  {d.distanceRemainingKm != null ? (
                    <p className="text-sm font-semibold text-secondary-700 dark:text-slate-200">{d.distanceRemainingKm} km · {d.etaMinutes} min ETA</p>
                  ) : (
                    <p className="text-sm text-secondary-400 dark:text-slate-500">—</p>
                  )}
                </div>
                <div className="min-w-[11rem]">
                  <p className="inline-flex items-center gap-1 text-xs uppercase tracking-wide text-secondary-400 dark:text-slate-500">
                    <MapPin size={12} aria-hidden="true" /> Live position
                  </p>
                  {ACTIVE_STATUSES.includes(d.status) && hasRealLocation(d.liveLocation) ? (
                    <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" aria-hidden="true" />
                      {d.liveLocation.coordinates[1].toFixed(4)}, {d.liveLocation.coordinates[0].toFixed(4)}
                      <span className="text-xs font-normal text-secondary-400 dark:text-slate-500">· {formatTime(d.lastLocationUpdate)}</span>
                    </p>
                  ) : (
                    <p className="text-sm text-secondary-400 dark:text-slate-500">No live signal</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between gap-4 border-t border-secondary-200/70 px-5 py-3.5 dark:border-white/10">
            <p className="text-xs text-secondary-400 dark:text-slate-500">
              Page {pagination.page} of {pagination.totalPages} · {pagination.total} deliveries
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

export default Deliveries;
