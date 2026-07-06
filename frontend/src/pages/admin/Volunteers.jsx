import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  Search,
  HandHeart,
  ChevronLeft,
  ChevronRight,
  Star,
  Truck,
  Ban,
  CheckCircle2,
  MapPin,
  Navigation,
} from 'lucide-react';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import AdminStatusSelect from '../../components/admin/AdminStatusSelect';
import { deriveUserStatus } from '../../components/admin/userStatus';
import useSocket from '../../hooks/useSocket';
import {
  fetchVolunteers,
  fetchTrackedVolunteer,
  suspendUser,
  activateUser,
  applyUserStatusUpdate,
  clearAdminFeedback,
  clearTrackedVolunteer,
} from '../../store/slices/adminSlice';

const STATUS_FILTER_KEYS = [
  { value: '', key: 'admin.usersPage.allStatuses' },
  { value: 'active', key: 'admin.usersPage.active' },
  { value: 'suspended', key: 'admin.usersPage.suspended' },
  { value: 'pending', key: 'admin.usersPage.pendingApproval' },
];

const hasRealLocation = (location) =>
  Array.isArray(location?.coordinates) && location.coordinates.length === 2 && location.coordinates.some((c) => c !== 0);

const Volunteers = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const socket = useSocket();
  const { volunteers, volunteersStatus, trackedVolunteer, trackedVolunteerStatus, actionStatus, actionMessage, actionError } =
    useSelector((state) => state.admin);

  // Cross-admin live sync: another admin session changing a status patches
  // this table immediately, without waiting on the next fetch.
  useEffect(() => {
    if (!socket) return undefined;
    const handleUpdate = (payload) => dispatch(applyUserStatusUpdate(payload));
    socket.on('admin:user_status_updated', handleUpdate);
    return () => socket.off('admin:user_status_updated', handleUpdate);
  }, [socket, dispatch]);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null); // { type: 'suspend'|'activate'|'track', volunteer }
  const [suspendReason, setSuspendReason] = useState('');

  useEffect(() => {
    const handle = setTimeout(() => {
      dispatch(fetchVolunteers({ page, limit: 10, search: search.trim() || undefined, status: status || undefined }));
    }, 350);
    return () => clearTimeout(handle);
  }, [dispatch, search, status, page]);

  useEffect(() => () => dispatch(clearAdminFeedback()), [dispatch]);

  useEffect(() => {
    if (actionStatus !== 'succeeded' || modal?.type === 'track') return;
    const closeHandle = setTimeout(() => setModal(null), 0);
    const clearHandle = setTimeout(() => dispatch(clearAdminFeedback()), 3000);
    return () => {
      clearTimeout(closeHandle);
      clearTimeout(clearHandle);
    };
  }, [actionStatus, dispatch, modal]);

  const openModal = (type, volunteer) => {
    dispatch(clearAdminFeedback());
    setSuspendReason('');
    setModal({ type, volunteer });
    if (type === 'track') dispatch(fetchTrackedVolunteer(volunteer._id));
  };

  const closeModal = () => {
    if (modal?.type === 'track') dispatch(clearTrackedVolunteer());
    setModal(null);
  };

  const handleConfirm = () => {
    if (!modal) return;
    const { type, volunteer } = modal;
    if (type === 'suspend') dispatch(suspendUser({ id: volunteer._id, reason: suspendReason }));
    else if (type === 'activate') dispatch(activateUser(volunteer._id));
  };

  const pagination = volunteers.pagination;
  const isLoading = volunteersStatus === 'loading' && !volunteers.items.length;
  const isBusy = actionStatus === 'loading';

  return (
    <div className="space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <HandHeart size={14} aria-hidden="true" /> {t('admin.volunteersPage.eyebrow')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('admin.volunteersPage.heading')}</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          {t('admin.volunteersPage.subheading')}
        </p>
      </div>

      <AnimatePresence mode="wait">
        {actionStatus === 'succeeded' && actionMessage && modal?.type !== 'track' && <Alert variant="success">{actionMessage}</Alert>}
        {actionStatus === 'failed' && actionError && modal?.type !== 'track' && <Alert variant="error">{actionError}</Alert>}
      </AnimatePresence>

      <div className="glass-card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary-400" aria-hidden="true" />
          <input
            type="text"
            className="input-field !pl-10"
            placeholder={t('admin.volunteersPage.searchPlaceholder')}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select className="input-field !w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          {STATUS_FILTER_KEYS.map((s) => <option key={s.value} value={s.value}>{t(s.key)}</option>)}
        </select>
      </div>

      <div className="glass-card overflow-hidden p-0">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-14 w-full" />)}
          </div>
        ) : volunteers.items.length === 0 ? (
          <div className="grid place-items-center gap-3 px-6 py-14 text-center">
            <HandHeart size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
            <p className="text-sm text-secondary-500 dark:text-slate-400">{t('admin.volunteersPage.noVolunteers')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-secondary-200/70 text-xs font-semibold uppercase tracking-wider text-secondary-400 dark:border-white/10 dark:text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">{t('admin.volunteersPage.colVolunteer')}</th>
                  <th className="px-5 py-3.5">{t('admin.volunteersPage.colRating')}</th>
                  <th className="px-5 py-3.5">{t('admin.volunteersPage.colDeliveries')}</th>
                  <th className="px-5 py-3.5">{t('admin.volunteersPage.colStatus')}</th>
                  <th className="px-5 py-3.5 text-right">{t('admin.volunteersPage.colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-200/70 dark:divide-white/10">
                {volunteers.items.map((v) => (
                  <tr key={v._id} className="transition-colors hover:bg-primary/5">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-secondary-900 dark:text-white">{v.name}</p>
                      <p className="text-xs text-secondary-400 dark:text-slate-500">{v.email} · {v.volunteerProfile?.vehicleType || t('admin.volunteersPage.vehicleNA')}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1 font-semibold text-secondary-700 dark:text-slate-200">
                        <Star size={14} className="text-warning" fill="currentColor" aria-hidden="true" />
                        {v.rating ? v.rating.toFixed(1) : '—'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-secondary-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Truck size={14} className="text-secondary-400" aria-hidden="true" />
                        {t('admin.volunteersPage.completed', { count: v.completedDeliveries })}
                        {v.activeDeliveries > 0 && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{t('admin.volunteersPage.active', { count: v.activeDeliveries })}</span>}
                      </span>
                    </td>
                    <td className="px-5 py-3.5"><AdminStatusSelect user={v} /></td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button type="button" title={t('admin.volunteersPage.trackVolunteer')} onClick={() => openModal('track', v)} className="rounded-lg p-2 text-secondary-500 hover:bg-primary/10 hover:text-primary dark:text-slate-400">
                          <Navigation size={16} aria-hidden="true" />
                        </button>
                        {deriveUserStatus(v) === 'suspended' ? (
                          <button type="button" title={t('admin.volunteersPage.reactivateAccount')} onClick={() => openModal('activate', v)} className="rounded-lg p-2 text-secondary-500 hover:bg-success/10 hover:text-success dark:text-slate-400">
                            <CheckCircle2 size={16} aria-hidden="true" />
                          </button>
                        ) : (
                          <button type="button" title={t('admin.volunteersPage.suspendAccount')} onClick={() => openModal('suspend', v)} className="rounded-lg p-2 text-secondary-500 hover:bg-warning/10 hover:text-warning dark:text-slate-400">
                            <Ban size={16} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-4 border-t border-secondary-200/70 px-5 py-3.5 dark:border-white/10">
            <p className="text-xs text-secondary-400 dark:text-slate-500">
              {t('admin.volunteersPage.pageOf', { page: pagination.page, totalPages: pagination.totalPages, total: pagination.total })}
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

      {/* Suspend */}
      <Modal open={modal?.type === 'suspend'} onClose={closeModal} title={t('admin.volunteersPage.suspendTitle', { name: modal?.volunteer?.name || '' })}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">{t('admin.volunteersPage.suspendBody')}</p>
          <textarea rows={3} className="input-field" placeholder={t('admin.volunteersPage.suspendPlaceholder')} value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} />
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">{t('common.cancel')}</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary !bg-warning hover:!bg-amber-600">{isBusy ? t('admin.volunteersPage.suspending') : t('admin.volunteersPage.suspendConfirm')}</button>
          </div>
        </div>
      </Modal>

      {/* Activate */}
      <Modal open={modal?.type === 'activate'} onClose={closeModal} title={t('admin.volunteersPage.reactivateTitle', { name: modal?.volunteer?.name || '' })}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">{t('admin.volunteersPage.reactivateBody')}</p>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">{t('common.cancel')}</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary">{isBusy ? t('admin.volunteersPage.reactivating') : t('admin.volunteersPage.reactivateConfirm')}</button>
          </div>
        </div>
      </Modal>

      {/* Track */}
      <Modal open={modal?.type === 'track'} onClose={closeModal} title={t('admin.volunteersPage.trackTitle', { name: modal?.volunteer?.name || '' })} maxWidthClassName="max-w-xl">
        {trackedVolunteerStatus === 'loading' && !trackedVolunteer ? (
          <div className="space-y-3">
            <div className="skeleton h-6 w-2/3" />
            <div className="skeleton h-24 w-full" />
          </div>
        ) : trackedVolunteer ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-secondary-200/70 bg-white/40 p-4 dark:border-white/10 dark:bg-white/[0.02]">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-bold text-white">
                {trackedVolunteer.volunteer?.name?.charAt(0)?.toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-secondary-900 dark:text-white">{trackedVolunteer.volunteer?.name}</p>
                <p className="text-xs text-secondary-400 dark:text-slate-500">
                  {trackedVolunteer.volunteer?.vehicleType || t('admin.volunteersPage.vehicleNA')} ·{' '}
                  <span className="inline-flex items-center gap-1"><Star size={12} className="text-warning" fill="currentColor" aria-hidden="true" />{(trackedVolunteer.volunteer?.rating || 0).toFixed(1)}</span>
                  {' · '}{t('admin.volunteersPage.completed', { count: trackedVolunteer.volunteer?.completedDeliveries || 0 })}
                </p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${trackedVolunteer.volunteer?.isAvailable ? 'bg-success/10 text-success' : 'bg-secondary-200/60 text-secondary-500 dark:bg-white/5 dark:text-slate-400'}`}>
                {trackedVolunteer.volunteer?.isAvailable ? t('admin.volunteersPage.available') : t('admin.volunteersPage.unavailable')}
              </span>
            </div>

            <div className="rounded-xl border border-secondary-200/70 p-4 dark:border-white/10">
              <p className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-secondary-700 dark:text-slate-200">
                <MapPin size={15} className="text-primary" aria-hidden="true" /> {t('admin.volunteersPage.lastKnownLocation')}
              </p>
              {hasRealLocation(trackedVolunteer.volunteer?.location) ? (
                <p className="text-sm text-secondary-500 dark:text-slate-400">
                  {trackedVolunteer.volunteer.location.coordinates[1].toFixed(5)}, {trackedVolunteer.volunteer.location.coordinates[0].toFixed(5)}
                </p>
              ) : (
                <p className="text-sm text-secondary-400 dark:text-slate-500">{t('admin.volunteersPage.noLiveLocation')}</p>
              )}
              <Link to="/admin/live-map" onClick={closeModal} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                {t('admin.volunteersPage.openLiveMap')} <Navigation size={14} aria-hidden="true" />
              </Link>
            </div>

            <div className="rounded-xl border border-secondary-200/70 p-4 dark:border-white/10">
              <p className="mb-2 text-sm font-semibold text-secondary-700 dark:text-slate-200">{t('admin.volunteersPage.currentAssignment')}</p>
              {trackedVolunteer.activeDelivery ? (
                <div className="space-y-1.5 text-sm text-secondary-600 dark:text-slate-300">
                  <p>{t('admin.volunteersPage.assignmentFor', { food: trackedVolunteer.activeDelivery.donation?.foodName, ngo: trackedVolunteer.activeDelivery.ngo?.name })}</p>
                  <p className="text-xs text-secondary-400 dark:text-slate-500">
                    {t('admin.volunteersPage.statusLabel', { status: trackedVolunteer.activeDelivery.status ? t(`donation.status.${trackedVolunteer.activeDelivery.status}`, trackedVolunteer.activeDelivery.status.replace(/_/g, ' ')) : '' })}
                    {trackedVolunteer.activeDelivery.lastLocationUpdate && t('admin.volunteersPage.updatedAt', { time: new Date(trackedVolunteer.activeDelivery.lastLocationUpdate).toLocaleTimeString() })}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-secondary-400 dark:text-slate-500">{t('admin.volunteersPage.noActiveDelivery')}</p>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-secondary-400 dark:text-slate-500">{t('admin.volunteersPage.couldNotLoad')}</p>
        )}
      </Modal>
    </div>
  );
};

export default Volunteers;
