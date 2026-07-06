import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Search, Soup, ChevronLeft, ChevronRight, RefreshCw, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import StatusBadge from '../../components/dashboard/StatusBadge';
import PriorityBadge from '../../components/volunteer/PriorityBadge';
import Alert from '../../components/common/Alert';
import { fetchDonationsMonitor, updateDonationStatus, applyDonationStatus, clearAdminFeedback } from '../../store/slices/adminSlice';
import useSocket from '../../hooks/useSocket';

const STATUS_FILTER_KEYS = [
  { value: '', key: 'admin.usersPage.allStatuses' },
  { value: 'pending', key: 'donation.status.pending' },
  { value: 'ngo_assigned', key: 'donation.status.ngo_assigned' },
  { value: 'volunteer_assigned', key: 'donation.status.volunteer_assigned' },
  { value: 'picked_up', key: 'donation.status.picked_up' },
  { value: 'in_transit', key: 'donation.status.in_transit' },
  { value: 'delivered', key: 'donation.status.delivered' },
  { value: 'cancelled', key: 'donation.status.cancelled' },
  { value: 'expired', key: 'donation.status.expired' },
];

// Same vocabulary as the filter above, minus the "all" option — used for the
// per-row status override dropdown.
const STATUS_OPTIONS = STATUS_FILTER_KEYS.slice(1);

const REFRESH_MS = 30000;

const Donations = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const socket = useSocket();
  const { donations, donationsStatus, actionStatus, actionError } = useSelector((state) => state.admin);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [lastSync, setLastSync] = useState(null);
  const [savingId, setSavingId] = useState(null);

  // Cross-admin live sync: another admin session changing a donation's status
  // patches this table immediately, without waiting on the 30s poll below.
  useEffect(() => {
    if (!socket) return undefined;
    const handleUpdate = (payload) => dispatch(applyDonationStatus(payload));
    socket.on('admin:donation_updated', handleUpdate);
    return () => socket.off('admin:donation_updated', handleUpdate);
  }, [socket, dispatch]);

  const handleStatusChange = (donation, nextStatus) => {
    if (nextStatus === donation.status) return;
    dispatch(clearAdminFeedback());
    setSavingId(donation.id);
    dispatch(updateDonationStatus({ id: donation.id, status: nextStatus })).finally(() => setSavingId(null));
  };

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
            <Soup size={14} aria-hidden="true" /> {t('admin.donationsPage.eyebrow')}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('admin.donationsPage.heading')}</h1>
          <p className="mt-2 max-w-2xl text-sm text-secondary-500 dark:text-slate-400">
            {t('admin.donationsPage.subheading')}
          </p>
        </div>
        <button type="button" onClick={load} className="btn-secondary !px-4 !py-2 text-sm">
          <RefreshCw size={15} aria-hidden="true" /> {t('common.refresh')}
        </button>
      </div>

      {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}

      <div className="glass-card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary-400" aria-hidden="true" />
          <input
            type="text"
            className="input-field !pl-10"
            placeholder={t('admin.donationsPage.searchPlaceholder')}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select className="input-field !w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          {STATUS_FILTER_KEYS.map((s) => <option key={s.value} value={s.value}>{t(s.key)}</option>)}
        </select>
        {lastSync && (
          <span className="inline-flex items-center gap-1.5 text-xs text-secondary-400 dark:text-slate-500">
            <Clock size={13} aria-hidden="true" /> {t('admin.donationsPage.synced', { time: lastSync.toLocaleTimeString() })}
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
            <p className="text-sm text-secondary-500 dark:text-slate-400">{t('admin.donationsPage.noDonations')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-sm">
              <thead className="border-b border-secondary-200/70 text-xs font-semibold uppercase tracking-wider text-secondary-400 dark:border-white/10 dark:text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">{t('admin.donationsPage.colFoodItem')}</th>
                  <th className="px-5 py-3.5">{t('admin.donationsPage.colDonor')}</th>
                  <th className="px-5 py-3.5">{t('admin.donationsPage.colNgo')}</th>
                  <th className="px-5 py-3.5">{t('admin.donationsPage.colVolunteer')}</th>
                  <th className="px-5 py-3.5">{t('admin.donationsPage.colQuantity')}</th>
                  <th className="px-5 py-3.5">{t('admin.donationsPage.colStatus')}</th>
                  <th className="px-5 py-3.5">{t('admin.donationsPage.colPriority')}</th>
                  <th className="px-5 py-3.5">{t('admin.donationsPage.colEta')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-200/70 dark:divide-white/10">
                {donations.items.map((d) => (
                  <tr key={d.id} className="transition-colors hover:bg-primary/5">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-secondary-900 dark:text-white">{d.foodName}</p>
                      <p className="text-xs text-secondary-400 dark:text-slate-500">{t('admin.donationsPage.mealsCategory', { meals: d.estimatedMeals, category: d.category })}</p>
                    </td>
                    <td className="px-5 py-3.5 text-secondary-600 dark:text-slate-300">{d.donor?.name || '—'}</td>
                    <td className="px-5 py-3.5 text-secondary-600 dark:text-slate-300">{d.ngo?.ngoProfile?.organizationName || d.ngo?.name || '—'}</td>
                    <td className="px-5 py-3.5 text-secondary-600 dark:text-slate-300">{d.volunteer?.name || '—'}</td>
                    <td className="px-5 py-3.5 text-secondary-600 dark:text-slate-300">{d.quantity?.value} {d.quantity?.unit}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={d.status} />
                        <select
                          className="input-field !w-auto !py-1 text-xs"
                          value={d.status}
                          disabled={savingId === d.id}
                          onChange={(e) => handleStatusChange(d, e.target.value)}
                          aria-label={t('admin.donationsPage.colStatus')}
                        >
                          {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{t(s.key)}</option>)}
                        </select>
                      </div>
                    </td>
                    <td className="px-5 py-3.5"><PriorityBadge priority={d.priority} /></td>
                    <td className="px-5 py-3.5 text-secondary-600 dark:text-slate-300">{d.etaMinutes ? t('admin.donationsPage.etaMinutes', { minutes: d.etaMinutes }) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-4 border-t border-secondary-200/70 px-5 py-3.5 dark:border-white/10">
            <p className="text-xs text-secondary-400 dark:text-slate-500">
              {t('admin.donationsPage.pageOf', { page: pagination.page, totalPages: pagination.totalPages, total: pagination.total })}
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
