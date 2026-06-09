import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence } from 'framer-motion';
import {
  Search,
  Building2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Ban,
  ShieldCheck,
  Gauge,
} from 'lucide-react';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import FormField from '../../components/common/FormField';
import AdminStatusBadge from '../../components/admin/AdminStatusBadge';
import {
  fetchNgos,
  approveNgo,
  rejectNgo,
  suspendNgo,
  verifyNgo,
  activateUser,
  clearAdminFeedback,
} from '../../store/slices/adminSlice';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending approval' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'suspended', label: 'Suspended' },
];

const formatDate = (date) => (date ? new Date(date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—');

const Ngos = () => {
  const dispatch = useDispatch();
  const { ngos, ngosStatus, actionStatus, actionMessage, actionError } = useSelector((state) => state.admin);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const [modal, setModal] = useState(null); // { type, ngo }
  const [note, setNote] = useState('');
  const [suspendReason, setSuspendReason] = useState('');

  useEffect(() => {
    const handle = setTimeout(() => {
      dispatch(fetchNgos({ page, limit: 10, search: search.trim() || undefined, status: status || undefined }));
    }, 350);
    return () => clearTimeout(handle);
  }, [dispatch, search, status, page]);

  useEffect(() => () => dispatch(clearAdminFeedback()), [dispatch]);

  useEffect(() => {
    if (actionStatus !== 'succeeded') return;
    const closeHandle = setTimeout(() => setModal(null), 0);
    const clearHandle = setTimeout(() => dispatch(clearAdminFeedback()), 3000);
    return () => {
      clearTimeout(closeHandle);
      clearTimeout(clearHandle);
    };
  }, [actionStatus, dispatch]);

  const openModal = (type, ngo) => {
    dispatch(clearAdminFeedback());
    setModal({ type, ngo });
    setNote('');
    setSuspendReason('');
  };
  const closeModal = () => setModal(null);

  const handleConfirm = () => {
    if (!modal) return;
    const { type, ngo } = modal;
    if (type === 'approve') dispatch(approveNgo({ id: ngo._id, note }));
    else if (type === 'reject') dispatch(rejectNgo({ id: ngo._id, note }));
    else if (type === 'verify') dispatch(verifyNgo(ngo._id));
    else if (type === 'suspend') dispatch(suspendNgo({ id: ngo._id, reason: suspendReason }));
    else if (type === 'activate') dispatch(activateUser(ngo._id));
  };

  const pagination = ngos.pagination;
  const isLoading = ngosStatus === 'loading' && !ngos.items.length;
  const isBusy = actionStatus === 'loading';

  return (
    <div className="space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <Building2 size={14} aria-hidden="true" /> NGO Management
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Partner organisations</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          Approve or reject new applications, verify registration details, suspend partners that breach policy, and
          keep an eye on each NGO's declared capacity versus its current active demand.
        </p>
      </div>

      <AnimatePresence mode="wait">
        {actionStatus === 'succeeded' && actionMessage && <Alert variant="success">{actionMessage}</Alert>}
        {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
      </AnimatePresence>

      <div className="glass-card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary-400" aria-hidden="true" />
          <input
            type="text"
            className="input-field !pl-10"
            placeholder="Search by organisation or email…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select className="input-field !w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          {STATUS_FILTERS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-28 w-full rounded-2xl" />)}
        </div>
      ) : ngos.items.length === 0 ? (
        <div className="glass-card grid place-items-center gap-3 px-6 py-14 text-center">
          <Building2 size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
          <p className="text-sm text-secondary-500 dark:text-slate-400">No NGOs match these filters.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {ngos.items.map((ngo) => (
            <div key={ngo._id} className="glass-card space-y-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-secondary-900 dark:text-white">{ngo.ngoProfile?.organizationName || ngo.name}</p>
                  <p className="truncate text-xs text-secondary-400 dark:text-slate-500">{ngo.email} · Joined {formatDate(ngo.createdAt)}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <AdminStatusBadge user={ngo} />
                  {ngo.isEmailVerified && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-success">
                      <ShieldCheck size={12} aria-hidden="true" /> Verified
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 rounded-xl border border-secondary-200/70 bg-white/40 p-3 text-center dark:border-white/10 dark:bg-white/[0.02]">
                <div>
                  <p className="text-lg font-extrabold text-secondary-900 dark:text-white">{ngo.capacity || 0}</p>
                  <p className="text-[11px] uppercase tracking-wide text-secondary-400 dark:text-slate-500">Daily capacity</p>
                </div>
                <div>
                  <p className="text-lg font-extrabold text-secondary-900 dark:text-white">{ngo.activeAssignments || 0}</p>
                  <p className="text-[11px] uppercase tracking-wide text-secondary-400 dark:text-slate-500">Active demand</p>
                </div>
                <div>
                  <p className="inline-flex items-center gap-1 text-lg font-extrabold text-secondary-900 dark:text-white">
                    <Gauge size={15} className="text-primary" aria-hidden="true" />
                    {ngo.utilizationPercent === null ? '—' : `${ngo.utilizationPercent}%`}
                  </p>
                  <p className="text-[11px] uppercase tracking-wide text-secondary-400 dark:text-slate-500">Utilisation</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {ngo.approvalStatus === 'pending' && (
                  <>
                    <button type="button" onClick={() => openModal('approve', ngo)} className="btn-primary !px-4 !py-2 text-xs">
                      <CheckCircle2 size={14} aria-hidden="true" /> Approve
                    </button>
                    <button type="button" onClick={() => openModal('reject', ngo)} className="btn-secondary !px-4 !py-2 text-xs !text-danger">
                      <XCircle size={14} aria-hidden="true" /> Reject
                    </button>
                  </>
                )}
                {ngo.approvalStatus === 'approved' && (
                  ngo.isSuspended ? (
                    <button type="button" onClick={() => openModal('activate', ngo)} className="btn-secondary !px-4 !py-2 text-xs !text-success">
                      <CheckCircle2 size={14} aria-hidden="true" /> Reactivate
                    </button>
                  ) : (
                    <button type="button" onClick={() => openModal('suspend', ngo)} className="btn-secondary !px-4 !py-2 text-xs !text-warning">
                      <Ban size={14} aria-hidden="true" /> Suspend
                    </button>
                  )
                )}
                {!ngo.isEmailVerified && (
                  <button type="button" onClick={() => openModal('verify', ngo)} className="btn-secondary !px-4 !py-2 text-xs">
                    <ShieldCheck size={14} aria-hidden="true" /> Verify
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="glass-card flex items-center justify-between gap-4 px-5 py-3.5">
          <p className="text-xs text-secondary-400 dark:text-slate-500">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} NGOs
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

      {/* Approve */}
      <Modal open={modal?.type === 'approve'} onClose={closeModal} title={`Approve ${modal?.ngo?.ngoProfile?.organizationName || modal?.ngo?.name || ''}`}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">This NGO will be able to browse and accept donations immediately.</p>
          <FormField label="Note" id="approve-note" hint="Optional — included in the approval notification">
            <textarea id="approve-note" rows={2} className="input-field" value={note} onChange={(e) => setNote(e.target.value)} />
          </FormField>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary">{isBusy ? 'Approving…' : 'Approve NGO'}</button>
          </div>
        </div>
      </Modal>

      {/* Reject */}
      <Modal open={modal?.type === 'reject'} onClose={closeModal} title={`Reject ${modal?.ngo?.ngoProfile?.organizationName || modal?.ngo?.name || ''}`}>
        <div className="space-y-4">
          <FormField label="Reason" id="reject-note" hint="Shown to the applicant in their notification">
            <textarea id="reject-note" rows={3} className="input-field" placeholder="e.g. Registration documents could not be verified" value={note} onChange={(e) => setNote(e.target.value)} />
          </FormField>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary !bg-danger hover:!bg-red-600">{isBusy ? 'Rejecting…' : 'Reject application'}</button>
          </div>
        </div>
      </Modal>

      {/* Verify */}
      <Modal open={modal?.type === 'verify'} onClose={closeModal} title={`Verify ${modal?.ngo?.ngoProfile?.organizationName || modal?.ngo?.name || ''}`}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">
            Marks this NGO's identity and registration details as verified. This is a one-way action shown publicly as a trust signal.
          </p>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary">{isBusy ? 'Verifying…' : 'Mark as verified'}</button>
          </div>
        </div>
      </Modal>

      {/* Suspend */}
      <Modal open={modal?.type === 'suspend'} onClose={closeModal} title={`Suspend ${modal?.ngo?.ngoProfile?.organizationName || modal?.ngo?.name || ''}`}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">This NGO will lose access immediately and be notified. You can reactivate it later.</p>
          <FormField label="Reason" id="ngo-suspend-reason" hint="Shown to the NGO in their notification">
            <textarea id="ngo-suspend-reason" rows={3} className="input-field" placeholder="e.g. Multiple donor complaints" value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} />
          </FormField>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary !bg-warning hover:!bg-amber-600">{isBusy ? 'Suspending…' : 'Suspend NGO'}</button>
          </div>
        </div>
      </Modal>

      {/* Reactivate */}
      <Modal open={modal?.type === 'activate'} onClose={closeModal} title={`Reactivate ${modal?.ngo?.ngoProfile?.organizationName || modal?.ngo?.name || ''}`}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">This will lift the suspension and restore the NGO's access.</p>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary">{isBusy ? 'Reactivating…' : 'Reactivate NGO'}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Ngos;
