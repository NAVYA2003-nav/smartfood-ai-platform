import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  Search,
  Users as UsersIcon,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Ban,
  CheckCircle2,
  Shuffle,
  Trash2,
} from 'lucide-react';
import Modal from '../../components/common/Modal';
import Alert from '../../components/common/Alert';
import FormField from '../../components/common/FormField';
import AdminStatusSelect from '../../components/admin/AdminStatusSelect';
import { deriveUserStatus } from '../../components/admin/userStatus';
import useSocket from '../../hooks/useSocket';
import {
  fetchUsers,
  suspendUser,
  activateUser,
  changeUserRole,
  deleteUser,
  updateUser,
  applyUserStatusUpdate,
  clearAdminFeedback,
} from '../../store/slices/adminSlice';

const ROLE_FILTER_KEYS = [
  { value: '', key: 'allRoles' },
  { value: 'donor', key: 'donors' },
  { value: 'ngo', key: 'ngos' },
  { value: 'volunteer', key: 'volunteers' },
];

const STATUS_FILTER_KEYS = [
  { value: '', key: 'allStatuses' },
  { value: 'active', key: 'active' },
  { value: 'suspended', key: 'suspended' },
  { value: 'inactive', key: 'inactive' },
  { value: 'pending', key: 'pendingApproval' },
  { value: 'approved', key: 'approved' },
  { value: 'rejected', key: 'rejected' },
];

const ROLE_CHANGE_OPTIONS = ['donor', 'ngo', 'volunteer'];

const formatDate = (date) => (date ? new Date(date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—');

const Users = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const socket = useSocket();
  const { users, usersStatus, actionStatus, actionMessage, actionError } = useSelector((state) => state.admin);

  // Cross-admin live sync: another admin session changing a status patches
  // this table immediately, without waiting on the next fetch.
  useEffect(() => {
    if (!socket) return undefined;
    const handleUpdate = (payload) => dispatch(applyUserStatusUpdate(payload));
    socket.on('admin:user_status_updated', handleUpdate);
    return () => socket.off('admin:user_status_updated', handleUpdate);
  }, [socket, dispatch]);

  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const [modal, setModal] = useState(null); // { type: 'edit'|'suspend'|'role'|'delete', user }
  const [editForm, setEditForm] = useState({ name: '', phone: '' });
  const [suspendReason, setSuspendReason] = useState('');
  const [newRole, setNewRole] = useState('donor');

  useEffect(() => {
    const handle = setTimeout(() => {
      dispatch(
        fetchUsers({
          page,
          limit: 10,
          search: search.trim() || undefined,
          role: role || undefined,
          status: status || undefined,
        })
      );
    }, 350);
    return () => clearTimeout(handle);
  }, [dispatch, search, role, status, page]);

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

  const openModal = (type, user) => {
    dispatch(clearAdminFeedback());
    setModal({ type, user });
    if (type === 'edit') setEditForm({ name: user.name || '', phone: user.phone || '' });
    if (type === 'suspend') setSuspendReason('');
    if (type === 'role') setNewRole(ROLE_CHANGE_OPTIONS.find((r) => r !== user.role) || 'donor');
  };

  const closeModal = () => setModal(null);

  const handleResetFilters = () => {
    setSearch('');
    setRole('');
    setStatus('');
    setPage(1);
  };

  const handleConfirm = () => {
    if (!modal) return;
    const { type, user } = modal;
    if (type === 'edit') dispatch(updateUser({ id: user._id, payload: editForm }));
    else if (type === 'suspend') dispatch(suspendUser({ id: user._id, reason: suspendReason }));
    else if (type === 'activate') dispatch(activateUser(user._id));
    else if (type === 'role') dispatch(changeUserRole({ id: user._id, role: newRole }));
    else if (type === 'delete') dispatch(deleteUser(user._id));
  };

  const pagination = users.pagination;
  const isLoading = usersStatus === 'loading' && !users.items.length;
  const isBusy = actionStatus === 'loading';

  return (
    <div className="space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <UsersIcon size={14} aria-hidden="true" /> {t('admin.usersPage.eyebrow')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('admin.usersPage.heading')}</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          {t('admin.usersPage.subheading')}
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
            placeholder={t('admin.usersPage.searchPlaceholder')}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select className="input-field !w-auto" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
          {ROLE_FILTER_KEYS.map((r) => <option key={r.value} value={r.value}>{t(`admin.usersPage.${r.key}`)}</option>)}
        </select>
        <select className="input-field !w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          {STATUS_FILTER_KEYS.map((s) => <option key={s.value} value={s.value}>{t(`admin.usersPage.${s.key}`)}</option>)}
        </select>
        {(search || role || status) && (
          <button type="button" onClick={handleResetFilters} className="text-sm font-semibold text-primary hover:underline">
            {t('admin.usersPage.clearFilters')}
          </button>
        )}
      </div>

      <div className="glass-card overflow-hidden p-0">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-14 w-full" />)}
          </div>
        ) : users.items.length === 0 ? (
          <div className="grid place-items-center gap-3 px-6 py-14 text-center">
            <UsersIcon size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
            <p className="text-sm text-secondary-500 dark:text-slate-400">{t('admin.usersPage.noAccounts')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-secondary-200/70 text-xs font-semibold uppercase tracking-wider text-secondary-400 dark:border-white/10 dark:text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">{t('admin.usersPage.colName')}</th>
                  <th className="px-5 py-3.5">{t('admin.usersPage.colRole')}</th>
                  <th className="px-5 py-3.5">{t('admin.usersPage.colStatus')}</th>
                  <th className="px-5 py-3.5">{t('admin.usersPage.colJoined')}</th>
                  <th className="px-5 py-3.5 text-right">{t('admin.usersPage.colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-200/70 dark:divide-white/10">
                {users.items.map((u) => (
                  <tr key={u._id} className="transition-colors hover:bg-primary/5">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-secondary-900 dark:text-white">{u.name}</p>
                      <p className="text-xs text-secondary-400 dark:text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-secondary-600 dark:text-slate-300">{t(`roles.${u.role}`, u.role)}</td>
                    <td className="px-5 py-3.5"><AdminStatusSelect user={u} /></td>
                    <td className="px-5 py-3.5 text-secondary-500 dark:text-slate-400">{formatDate(u.createdAt)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button type="button" title={t('admin.usersPage.editProfile')} onClick={() => openModal('edit', u)} className="rounded-lg p-2 text-secondary-500 hover:bg-primary/10 hover:text-primary dark:text-slate-400">
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        {deriveUserStatus(u) === 'suspended' ? (
                          <button type="button" title={t('admin.usersPage.reactivateAccount')} onClick={() => openModal('activate', u)} className="rounded-lg p-2 text-secondary-500 hover:bg-success/10 hover:text-success dark:text-slate-400">
                            <CheckCircle2 size={16} aria-hidden="true" />
                          </button>
                        ) : (
                          <button type="button" title={t('admin.usersPage.suspendAccount')} onClick={() => openModal('suspend', u)} className="rounded-lg p-2 text-secondary-500 hover:bg-warning/10 hover:text-warning dark:text-slate-400">
                            <Ban size={16} aria-hidden="true" />
                          </button>
                        )}
                        <button type="button" title={t('admin.usersPage.changeRole')} onClick={() => openModal('role', u)} className="rounded-lg p-2 text-secondary-500 hover:bg-accent/10 hover:text-accent-600 dark:text-slate-400">
                          <Shuffle size={16} aria-hidden="true" />
                        </button>
                        <button type="button" title={t('admin.usersPage.deleteAccount')} onClick={() => openModal('delete', u)} className="rounded-lg p-2 text-secondary-500 hover:bg-danger/10 hover:text-danger dark:text-slate-400">
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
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
              {t('admin.usersPage.pageOf', { page: pagination.page, totalPages: pagination.totalPages, total: pagination.total })}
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

      {/* Edit profile */}
      <Modal open={modal?.type === 'edit'} onClose={closeModal} title={t('admin.usersPage.editTitle', { name: modal?.user?.name || '' })}>
        <div className="space-y-4">
          <FormField label={t('admin.usersPage.fullName')} id="edit-name">
            <input id="edit-name" type="text" className="input-field" value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
          </FormField>
          <FormField label={t('admin.usersPage.phone')} id="edit-phone" hint={t('common.optional')}>
            <input id="edit-phone" type="text" className="input-field" value={editForm.phone} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))} />
          </FormField>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">{t('common.cancel')}</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary">{isBusy ? t('admin.usersPage.saving') : t('admin.usersPage.saveChanges')}</button>
          </div>
        </div>
      </Modal>

      {/* Suspend */}
      <Modal open={modal?.type === 'suspend'} onClose={closeModal} title={t('admin.usersPage.suspendTitle', { name: modal?.user?.name || '' })}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">
            {t('admin.usersPage.suspendWarning')}
          </p>
          <FormField label={t('admin.usersPage.reasonLabel')} id="suspend-reason" hint={t('admin.usersPage.reasonHint')}>
            <textarea id="suspend-reason" rows={3} className="input-field" placeholder={t('admin.usersPage.reasonPlaceholder')} value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} />
          </FormField>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">{t('common.cancel')}</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary !bg-warning hover:!bg-amber-600">{isBusy ? t('admin.usersPage.suspending') : t('admin.usersPage.suspendConfirm')}</button>
          </div>
        </div>
      </Modal>

      {/* Activate */}
      <Modal open={modal?.type === 'activate'} onClose={closeModal} title={t('admin.usersPage.reactivateTitle', { name: modal?.user?.name || '' })}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">
            {t('admin.usersPage.reactivateBody')}
          </p>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">{t('common.cancel')}</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary">{isBusy ? t('admin.usersPage.reactivating') : t('admin.usersPage.reactivateConfirm')}</button>
          </div>
        </div>
      </Modal>

      {/* Change role */}
      <Modal open={modal?.type === 'role'} onClose={closeModal} title={t('admin.usersPage.roleTitle', { name: modal?.user?.name || '' })}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">
            {t('admin.usersPage.roleBody', { role: t(`roles.${modal?.user?.role}`, modal?.user?.role) })}
          </p>
          <FormField label={t('admin.usersPage.newRole')} id="new-role">
            <select id="new-role" className="input-field" value={newRole} onChange={(e) => setNewRole(e.target.value)}>
              {ROLE_CHANGE_OPTIONS.map((r) => <option key={r} value={r}>{t(`roles.${r}`)}</option>)}
            </select>
          </FormField>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">{t('common.cancel')}</button>
            <button type="button" disabled={isBusy || newRole === modal?.user?.role} onClick={handleConfirm} className="btn-primary">{isBusy ? t('admin.usersPage.updating') : t('admin.usersPage.roleConfirm')}</button>
          </div>
        </div>
      </Modal>

      {/* Delete */}
      <Modal open={modal?.type === 'delete'} onClose={closeModal} title={t('admin.usersPage.deleteTitle', { name: modal?.user?.name || '' })}>
        <div className="space-y-4">
          <Alert variant="warning">{t('admin.usersPage.deleteWarning')}</Alert>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">{t('common.cancel')}</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-danger">{isBusy ? t('admin.usersPage.deleting') : t('admin.usersPage.deleteConfirm')}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Users;
