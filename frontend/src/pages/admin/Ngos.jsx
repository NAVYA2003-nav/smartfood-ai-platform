import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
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
import AdminStatusSelect from '../../components/admin/AdminStatusSelect';
import useSocket from '../../hooks/useSocket';
import {
  fetchNgos,
  approveNgo,
  rejectNgo,
  suspendNgo,
  verifyNgo,
  activateUser,
  applyUserStatusUpdate,
  clearAdminFeedback,
} from '../../store/slices/adminSlice';

const STATUS_FILTER_KEYS = [
  { value: '', key: 'admin.usersPage.allStatuses' },
  { value: 'pending', key: 'admin.usersPage.pendingApproval' },
  { value: 'approved', key: 'admin.usersPage.approved' },
  { value: 'rejected', key: 'admin.usersPage.rejected' },
  { value: 'suspended', key: 'admin.usersPage.suspended' },
];

const formatDate = (date) => (date ? new Date(date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—');

const Ngos = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const socket = useSocket();
  const { ngos, ngosStatus, actionStatus, actionMessage, actionError } = useSelector((state) => state.admin);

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
          <Building2 size={14} aria-hidden="true" /> {t('admin.ngosPage.eyebrow')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('admin.ngosPage.heading')}</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          {t('admin.ngosPage.subheading')}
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
            placeholder={t('admin.ngosPage.searchPlaceholder')}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select className="input-field !w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          {STATUS_FILTER_KEYS.map((s) => <option key={s.value} value={s.value}>{t(s.key)}</option>)}
        </select>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-28 w-full rounded-2xl" />)}
        </div>
      ) : ngos.items.length === 0 ? (
        <div className="glass-card grid place-items-center gap-3 px-6 py-14 text-center">
          <Building2 size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
          <p className="text-sm text-secondary-500 dark:text-slate-400">{t('admin.ngosPage.noNgos')}</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {ngos.items.map((ngo) => (
            <div key={ngo._id} className="glass-card space-y-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-secondary-900 dark:text-white">{ngo.ngoProfile?.organizationName || ngo.name}</p>
                  <p className="truncate text-xs text-secondary-400 dark:text-slate-500">{ngo.email} · {t('admin.ngosPage.joined', { date: formatDate(ngo.createdAt) })}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <AdminStatusSelect user={ngo} />
                  {ngo.isEmailVerified && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-success">
                      <ShieldCheck size={12} aria-hidden="true" /> {t('admin.ngosPage.verified')}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 rounded-xl border border-secondary-200/70 bg-white/40 p-3 text-center dark:border-white/10 dark:bg-white/[0.02]">
                <div>
                  <p className="text-lg font-extrabold text-secondary-900 dark:text-white">{ngo.capacity || 0}</p>
                  <p className="text-[11px] uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('admin.ngosPage.dailyCapacity')}</p>
                </div>
                <div>
                  <p className="text-lg font-extrabold text-secondary-900 dark:text-white">{ngo.activeAssignments || 0}</p>
                  <p className="text-[11px] uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('admin.ngosPage.activeDemand')}</p>
                </div>
                <div>
                  <p className="inline-flex items-center gap-1 text-lg font-extrabold text-secondary-900 dark:text-white">
                    <Gauge size={15} className="text-primary" aria-hidden="true" />
                    {ngo.utilizationPercent === null ? '—' : `${ngo.utilizationPercent}%`}
                  </p>
                  <p className="text-[11px] uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('admin.ngosPage.utilisation')}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {ngo.approvalStatus === 'pending' && (
                  <>
                    <button type="button" onClick={() => openModal('approve', ngo)} className="btn-primary !px-4 !py-2 text-xs">
                      <CheckCircle2 size={14} aria-hidden="true" /> {t('admin.ngosPage.approve')}
                    </button>
                    <button type="button" onClick={() => openModal('reject', ngo)} className="btn-secondary !px-4 !py-2 text-xs !text-danger">
                      <XCircle size={14} aria-hidden="true" /> {t('admin.ngosPage.reject')}
                    </button>
                  </>
                )}
                {ngo.approvalStatus === 'approved' && (
                  ngo.isSuspended ? (
                    <button type="button" onClick={() => openModal('activate', ngo)} className="btn-secondary !px-4 !py-2 text-xs !text-success">
                      <CheckCircle2 size={14} aria-hidden="true" /> {t('admin.ngosPage.reactivate')}
                    </button>
                  ) : (
                    <button type="button" onClick={() => openModal('suspend', ngo)} className="btn-secondary !px-4 !py-2 text-xs !text-warning">
                      <Ban size={14} aria-hidden="true" /> {t('admin.ngosPage.suspend')}
                    </button>
                  )
                )}
                {!ngo.isEmailVerified && (
                  <button type="button" onClick={() => openModal('verify', ngo)} className="btn-secondary !px-4 !py-2 text-xs">
                    <ShieldCheck size={14} aria-hidden="true" /> {t('admin.ngosPage.verify')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="glass-card flex flex-wrap items-center justify-center gap-4 px-5 py-3.5">
          <p className="text-xs text-secondary-400 dark:text-slate-500">
            {t('admin.ngosPage.pageOf', { page: pagination.page, totalPages: pagination.totalPages, total: pagination.total })}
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
      <Modal open={modal?.type === 'approve'} onClose={closeModal} title={t('admin.ngosPage.approveTitle', { name: modal?.ngo?.ngoProfile?.organizationName || modal?.ngo?.name || '' })}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">{t('admin.ngosPage.approveBody')}</p>
          <FormField label={t('admin.ngosPage.noteLabel')} id="approve-note" hint={t('admin.ngosPage.noteHint')}>
            <textarea id="approve-note" rows={2} className="input-field" value={note} onChange={(e) => setNote(e.target.value)} />
          </FormField>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">{t('common.cancel')}</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary">{isBusy ? t('admin.ngosPage.approving') : t('admin.ngosPage.approveConfirm')}</button>
          </div>
        </div>
      </Modal>

      {/* Reject */}
      <Modal open={modal?.type === 'reject'} onClose={closeModal} title={t('admin.ngosPage.rejectTitle', { name: modal?.ngo?.ngoProfile?.organizationName || modal?.ngo?.name || '' })}>
        <div className="space-y-4">
          <FormField label={t('admin.usersPage.reasonLabel')} id="reject-note" hint={t('admin.ngosPage.reasonHint')}>
            <textarea id="reject-note" rows={3} className="input-field" placeholder={t('admin.ngosPage.rejectPlaceholder')} value={note} onChange={(e) => setNote(e.target.value)} />
          </FormField>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">{t('common.cancel')}</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-danger">{isBusy ? t('admin.ngosPage.rejecting') : t('admin.ngosPage.rejectConfirm')}</button>
          </div>
        </div>
      </Modal>

      {/* Verify */}
      <Modal open={modal?.type === 'verify'} onClose={closeModal} title={t('admin.ngosPage.verifyTitle', { name: modal?.ngo?.ngoProfile?.organizationName || modal?.ngo?.name || '' })}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">
            {t('admin.ngosPage.verifyBody')}
          </p>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">{t('common.cancel')}</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary">{isBusy ? t('admin.ngosPage.verifying') : t('admin.ngosPage.verifyConfirm')}</button>
          </div>
        </div>
      </Modal>

      {/* Suspend */}
      <Modal open={modal?.type === 'suspend'} onClose={closeModal} title={t('admin.ngosPage.suspendTitle', { name: modal?.ngo?.ngoProfile?.organizationName || modal?.ngo?.name || '' })}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">{t('admin.ngosPage.suspendBody')}</p>
          <FormField label={t('admin.usersPage.reasonLabel')} id="ngo-suspend-reason" hint={t('admin.ngosPage.suspendReasonHint')}>
            <textarea id="ngo-suspend-reason" rows={3} className="input-field" placeholder={t('admin.ngosPage.suspendPlaceholder')} value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} />
          </FormField>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">{t('common.cancel')}</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary !bg-warning hover:!bg-amber-600">{isBusy ? t('admin.ngosPage.suspending') : t('admin.ngosPage.suspendConfirm')}</button>
          </div>
        </div>
      </Modal>

      {/* Reactivate */}
      <Modal open={modal?.type === 'activate'} onClose={closeModal} title={t('admin.ngosPage.reactivateTitle', { name: modal?.ngo?.ngoProfile?.organizationName || modal?.ngo?.name || '' })}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">{t('admin.ngosPage.reactivateBody')}</p>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">{t('common.cancel')}</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary">{isBusy ? t('admin.ngosPage.reactivating') : t('admin.ngosPage.reactivateConfirm')}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Ngos;
