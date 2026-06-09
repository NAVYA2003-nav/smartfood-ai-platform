import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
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
import AdminStatusBadge from '../../components/admin/AdminStatusBadge';
import { deriveUserStatus } from '../../components/admin/userStatus';
import {
  fetchVolunteers,
  fetchTrackedVolunteer,
  suspendUser,
  activateUser,
  clearAdminFeedback,
  clearTrackedVolunteer,
} from '../../store/slices/adminSlice';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'pending', label: 'Pending approval' },
];

const hasRealLocation = (location) =>
  Array.isArray(location?.coordinates) && location.coordinates.length === 2 && location.coordinates.some((c) => c !== 0);

const Volunteers = () => {
  const dispatch = useDispatch();
  const { volunteers, volunteersStatus, trackedVolunteer, trackedVolunteerStatus, actionStatus, actionMessage, actionError } =
    useSelector((state) => state.admin);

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
          <HandHeart size={14} aria-hidden="true" /> Volunteer Management
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Delivery volunteers</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          Review rating and delivery history, suspend or reactivate accounts, and track a volunteer's live location and
          current assignment in real time.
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
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select className="input-field !w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          {STATUS_FILTERS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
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
            <p className="text-sm text-secondary-500 dark:text-slate-400">No volunteers match these filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-secondary-200/70 text-xs font-semibold uppercase tracking-wider text-secondary-400 dark:border-white/10 dark:text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Volunteer</th>
                  <th className="px-5 py-3.5">Rating</th>
                  <th className="px-5 py-3.5">Deliveries</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-200/70 dark:divide-white/10">
                {volunteers.items.map((v) => (
                  <tr key={v._id} className="transition-colors hover:bg-primary/5">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-secondary-900 dark:text-white">{v.name}</p>
                      <p className="text-xs text-secondary-400 dark:text-slate-500">{v.email} · {v.volunteerProfile?.vehicleType || 'Vehicle n/a'}</p>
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
                        {v.completedDeliveries} completed
                        {v.activeDeliveries > 0 && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{v.activeDeliveries} active</span>}
                      </span>
                    </td>
                    <td className="px-5 py-3.5"><AdminStatusBadge user={v} /></td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button type="button" title="Track volunteer" onClick={() => openModal('track', v)} className="rounded-lg p-2 text-secondary-500 hover:bg-primary/10 hover:text-primary dark:text-slate-400">
                          <Navigation size={16} aria-hidden="true" />
                        </button>
                        {deriveUserStatus(v) === 'suspended' ? (
                          <button type="button" title="Reactivate account" onClick={() => openModal('activate', v)} className="rounded-lg p-2 text-secondary-500 hover:bg-success/10 hover:text-success dark:text-slate-400">
                            <CheckCircle2 size={16} aria-hidden="true" />
                          </button>
                        ) : (
                          <button type="button" title="Suspend account" onClick={() => openModal('suspend', v)} className="rounded-lg p-2 text-secondary-500 hover:bg-warning/10 hover:text-warning dark:text-slate-400">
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
          <div className="flex items-center justify-between gap-4 border-t border-secondary-200/70 px-5 py-3.5 dark:border-white/10">
            <p className="text-xs text-secondary-400 dark:text-slate-500">
              Page {pagination.page} of {pagination.totalPages} · {pagination.total} volunteers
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
      <Modal open={modal?.type === 'suspend'} onClose={closeModal} title={`Suspend ${modal?.volunteer?.name || ''}`}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">This volunteer will lose access immediately and be notified. You can reactivate later.</p>
          <textarea rows={3} className="input-field" placeholder="Reason for suspension (shown to the volunteer)" value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} />
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary !bg-warning hover:!bg-amber-600">{isBusy ? 'Suspending…' : 'Suspend volunteer'}</button>
          </div>
        </div>
      </Modal>

      {/* Activate */}
      <Modal open={modal?.type === 'activate'} onClose={closeModal} title={`Reactivate ${modal?.volunteer?.name || ''}`}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">This will lift the suspension and restore the volunteer's access.</p>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary">{isBusy ? 'Reactivating…' : 'Reactivate volunteer'}</button>
          </div>
        </div>
      </Modal>

      {/* Track */}
      <Modal open={modal?.type === 'track'} onClose={closeModal} title={`Track ${modal?.volunteer?.name || ''}`} maxWidthClassName="max-w-xl">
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
                  {trackedVolunteer.volunteer?.vehicleType || 'Vehicle n/a'} ·{' '}
                  <span className="inline-flex items-center gap-1"><Star size={12} className="text-warning" fill="currentColor" aria-hidden="true" />{(trackedVolunteer.volunteer?.rating || 0).toFixed(1)}</span>
                  {' · '}{trackedVolunteer.volunteer?.completedDeliveries || 0} completed
                </p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${trackedVolunteer.volunteer?.isAvailable ? 'bg-success/10 text-success' : 'bg-secondary-200/60 text-secondary-500 dark:bg-white/5 dark:text-slate-400'}`}>
                {trackedVolunteer.volunteer?.isAvailable ? 'Available' : 'Unavailable'}
              </span>
            </div>

            <div className="rounded-xl border border-secondary-200/70 p-4 dark:border-white/10">
              <p className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-secondary-700 dark:text-slate-200">
                <MapPin size={15} className="text-primary" aria-hidden="true" /> Last known location
              </p>
              {hasRealLocation(trackedVolunteer.volunteer?.location) ? (
                <p className="text-sm text-secondary-500 dark:text-slate-400">
                  {trackedVolunteer.volunteer.location.coordinates[1].toFixed(5)}, {trackedVolunteer.volunteer.location.coordinates[0].toFixed(5)}
                </p>
              ) : (
                <p className="text-sm text-secondary-400 dark:text-slate-500">No live location reported yet.</p>
              )}
              <Link to="/admin/live-map" onClick={closeModal} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                Open on Live Map <Navigation size={14} aria-hidden="true" />
              </Link>
            </div>

            <div className="rounded-xl border border-secondary-200/70 p-4 dark:border-white/10">
              <p className="mb-2 text-sm font-semibold text-secondary-700 dark:text-slate-200">Current assignment</p>
              {trackedVolunteer.activeDelivery ? (
                <div className="space-y-1.5 text-sm text-secondary-600 dark:text-slate-300">
                  <p><strong>{trackedVolunteer.activeDelivery.donation?.foodName}</strong> for {trackedVolunteer.activeDelivery.ngo?.name}</p>
                  <p className="text-xs text-secondary-400 dark:text-slate-500">
                    Status: {trackedVolunteer.activeDelivery.status?.replace(/_/g, ' ')}
                    {trackedVolunteer.activeDelivery.lastLocationUpdate && ` · Updated ${new Date(trackedVolunteer.activeDelivery.lastLocationUpdate).toLocaleTimeString()}`}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-secondary-400 dark:text-slate-500">No active delivery right now.</p>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-secondary-400 dark:text-slate-500">Could not load this volunteer's location.</p>
        )}
      </Modal>
    </div>
  );
};

export default Volunteers;
