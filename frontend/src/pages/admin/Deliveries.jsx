import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import { Truck, ChevronLeft, ChevronRight, RefreshCw, Radio, MapPin, Clock, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Alert from '../../components/common/Alert';
import {
  fetchDeliveriesMonitor,
  applyLiveDeliveryLocation,
  updateDeliveryStatus,
  applyDeliveryStatus,
  clearAdminFeedback,
} from '../../store/slices/adminSlice';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

// Raw Delivery.status vocabulary (distinct from the volunteer-side `stage` labels)
const STATUS_META = {
  assigned: { key: 'admin.deliveriesPage.assigned', className: 'bg-secondary-200/60 text-secondary-500 border-secondary-300 dark:bg-white/5 dark:text-slate-400 dark:border-white/10' },
  picked_up: { key: 'admin.deliveriesPage.pickedUp', className: 'bg-accent/10 text-accent-600 dark:text-accent-300 border-accent/30' },
  on_the_way: { key: 'admin.deliveriesPage.onTheWay', className: 'bg-warning/10 text-warning border-warning/30' },
  delivered: { key: 'admin.deliveriesPage.delivered', className: 'bg-success/10 text-success border-success/30' },
  cancelled: { key: 'admin.deliveriesPage.cancelled', className: 'bg-danger/10 text-danger border-danger/30' },
};

const STATUS_FILTER_KEYS = [
  { value: '', key: 'admin.deliveriesPage.allDeliveries' },
  { value: 'active', key: 'admin.deliveriesPage.activeOnly' },
  { value: 'assigned', key: 'admin.deliveriesPage.assigned' },
  { value: 'picked_up', key: 'admin.deliveriesPage.pickedUp' },
  { value: 'on_the_way', key: 'admin.deliveriesPage.onTheWay' },
  { value: 'delivered', key: 'admin.deliveriesPage.delivered' },
  { value: 'cancelled', key: 'admin.deliveriesPage.cancelled' },
];

const ACTIVE_STATUSES = ['assigned', 'picked_up', 'on_the_way'];

const STATUS_OPTIONS = [
  { value: 'assigned', key: 'admin.deliveriesPage.assigned' },
  { value: 'picked_up', key: 'admin.deliveriesPage.pickedUp' },
  { value: 'on_the_way', key: 'admin.deliveriesPage.onTheWay' },
  { value: 'delivered', key: 'admin.deliveriesPage.delivered' },
  { value: 'cancelled', key: 'admin.deliveriesPage.cancelled' },
];

const StatusPill = ({ status }) => {
  const { t } = useTranslation();
  const meta = STATUS_META[status] || STATUS_META.assigned;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${meta.className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {t(meta.key)}
    </span>
  );
};

const hasRealLocation = (location) =>
  Array.isArray(location?.coordinates) && location.coordinates.length === 2 && location.coordinates.some((c) => c !== 0);

const formatTime = (date) => (date ? new Date(date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '—');

const Deliveries = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { deliveries, deliveriesStatus, actionStatus, actionError } = useSelector((state) => state.admin);

  const [status, setStatus] = useState('active');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [lastSync, setLastSync] = useState(null);
  const [liveCount, setLiveCount] = useState(0);
  const [savingId, setSavingId] = useState(null);

  const handleStatusChange = (delivery, nextStatus) => {
    if (nextStatus === delivery.status) return;
    dispatch(clearAdminFeedback());
    setSavingId(delivery.id);
    dispatch(updateDeliveryStatus({ id: delivery.id, status: nextStatus })).finally(() => setSavingId(null));
  };

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = () => {
    const params = { page, limit: 12 };
    if (status) params.status = status;
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    dispatch(fetchDeliveriesMonitor(params)).then(() => setLastSync(new Date()));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, status, page, debouncedSearch]);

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
    // Cross-admin live sync: another admin session changing a delivery's
    // status patches this table immediately.
    const handleAdminUpdate = (payload) => dispatch(applyDeliveryStatus(payload));
    socket.on('volunteer:location_update', handleLocation);
    socket.on('admin:delivery_updated', handleAdminUpdate);
    return () => {
      socket.off('volunteer:location_update', handleLocation);
      socket.off('admin:delivery_updated', handleAdminUpdate);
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
            <Truck size={14} aria-hidden="true" /> {t('admin.deliveriesPage.eyebrow')}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('admin.deliveriesPage.heading')}</h1>
          <p className="mt-2 max-w-2xl text-sm text-secondary-500 dark:text-slate-400">
            {t('admin.deliveriesPage.subheading')}
          </p>
        </div>
        <button type="button" onClick={load} className="btn-secondary !px-4 !py-2 text-sm">
          <RefreshCw size={15} aria-hidden="true" /> {t('common.refresh')}
        </button>
      </div>

      {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}

      <div className="glass-card flex flex-wrap items-center gap-3 p-4">
        <select className="input-field !w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          {STATUS_FILTER_KEYS.map((s) => <option key={s.value} value={s.value}>{t(s.key)}</option>)}
        </select>
        <div className="relative flex-1 min-w-[180px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400 pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder={t('admin.deliveriesPage.searchPlaceholder')}
            className="input-field w-full pl-9 !py-2 text-sm"
          />
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
          <Radio size={13} aria-hidden="true" /> {t('admin.deliveriesPage.liveUpdates', { count: liveCount })}
        </span>
        {lastSync && (
          <span className="inline-flex items-center gap-1.5 text-xs text-secondary-400 dark:text-slate-500">
            <Clock size={13} aria-hidden="true" /> {t('admin.deliveriesPage.synced', { time: lastSync.toLocaleTimeString() })}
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
            <p className="text-sm text-secondary-500 dark:text-slate-400">{t('admin.deliveriesPage.noDeliveries')}</p>
          </div>
        ) : (
          <ul className="divide-y divide-secondary-200/70 dark:divide-white/10">
            {deliveries.items.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-4 px-5 py-4 transition-colors hover:bg-primary/5">
                <div className="min-w-[12rem] flex-1">
                  <p className="font-semibold text-secondary-900 dark:text-white">{d.donation?.foodName || t('admin.deliveriesPage.delivery')}</p>
                  <p className="text-xs text-secondary-400 dark:text-slate-500">
                    {d.donor?.name || '—'} → {d.ngo?.ngoProfile?.organizationName || d.ngo?.name || '—'}
                  </p>
                </div>
                <div className="min-w-[10rem]">
                  <p className="text-xs uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('admin.deliveriesPage.colVolunteer')}</p>
                  <p className="text-sm font-semibold text-secondary-700 dark:text-slate-200">{d.volunteer?.name || t('admin.deliveriesPage.unassigned')}</p>
                </div>
                <div className="min-w-[8rem]">
                  <p className="text-xs uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('admin.deliveriesPage.colStatus')}</p>
                  <div className="flex items-center gap-2">
                    <StatusPill status={d.status} />
                    <select
                      className="input-field !w-auto !py-1 text-xs"
                      value={d.status}
                      disabled={savingId === d.id}
                      onChange={(e) => handleStatusChange(d, e.target.value)}
                      aria-label={t('admin.deliveriesPage.colStatus')}
                    >
                      {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{t(s.key)}</option>)}
                    </select>
                  </div>
                </div>
                <div className="min-w-[9rem]">
                  <p className="text-xs uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('admin.deliveriesPage.colRoute')}</p>
                  {d.distanceRemainingKm != null ? (
                    <p className="text-sm font-semibold text-secondary-700 dark:text-slate-200">{t('admin.deliveriesPage.routeEta', { distance: d.distanceRemainingKm, minutes: d.etaMinutes })}</p>
                  ) : (
                    <p className="text-sm text-secondary-400 dark:text-slate-500">—</p>
                  )}
                </div>
                <div className="min-w-[11rem]">
                  <p className="inline-flex items-center gap-1 text-xs uppercase tracking-wide text-secondary-400 dark:text-slate-500">
                    <MapPin size={12} aria-hidden="true" /> {t('admin.deliveriesPage.livePosition')}
                  </p>
                  {ACTIVE_STATUSES.includes(d.status) && hasRealLocation(d.liveLocation) ? (
                    <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" aria-hidden="true" />
                      {d.liveLocation.coordinates[1].toFixed(4)}, {d.liveLocation.coordinates[0].toFixed(4)}
                      <span className="text-xs font-normal text-secondary-400 dark:text-slate-500">· {formatTime(d.lastLocationUpdate)}</span>
                    </p>
                  ) : (
                    <p className="text-sm text-secondary-400 dark:text-slate-500">{t('admin.deliveriesPage.noLiveSignal')}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-4 border-t border-secondary-200/70 px-5 py-3.5 dark:border-white/10">
            <p className="text-xs text-secondary-400 dark:text-slate-500">
              {t('admin.deliveriesPage.pageOf', { page: pagination.page, totalPages: pagination.totalPages, total: pagination.total })}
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
