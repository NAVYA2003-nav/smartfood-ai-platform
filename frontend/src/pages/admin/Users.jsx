import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence } from 'framer-motion';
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
import AdminStatusBadge from '../../components/admin/AdminStatusBadge';
import { ROLE_LABELS, deriveUserStatus } from '../../components/admin/userStatus';
import {
  fetchUsers,
  suspendUser,
  activateUser,
  changeUserRole,
  deleteUser,
  updateUser,
  clearAdminFeedback,
} from '../../store/slices/adminSlice';

const ROLE_FILTERS = [
  { value: '', label: 'All roles' },
  { value: 'donor', label: 'Donors' },
  { value: 'ngo', label: 'NGOs' },
  { value: 'volunteer', label: 'Volunteers' },
];

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'pending', label: 'Pending approval' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const ROLE_CHANGE_OPTIONS = ['donor', 'ngo', 'volunteer'];

const formatDate = (date) => (date ? new Date(date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—');

const Users = () => {
  const dispatch = useDispatch();
  const { users, usersStatus, actionStatus, actionMessage, actionError } = useSelector((state) => state.admin);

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
          <UsersIcon size={14} aria-hidden="true" /> User Management
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Donors, NGOs &amp; volunteers</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          Search, edit, suspend, reactivate, change roles, or remove accounts. Admin accounts are hidden here and
          cannot be modified through this screen.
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
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select className="input-field !w-auto" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
          {ROLE_FILTERS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        <select className="input-field !w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          {STATUS_FILTERS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        {(search || role || status) && (
          <button type="button" onClick={handleResetFilters} className="text-sm font-semibold text-primary hover:underline">
            Clear filters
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
            <p className="text-sm text-secondary-500 dark:text-slate-400">No accounts match these filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-secondary-200/70 text-xs font-semibold uppercase tracking-wider text-secondary-400 dark:border-white/10 dark:text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Name</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Joined</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-200/70 dark:divide-white/10">
                {users.items.map((u) => (
                  <tr key={u._id} className="transition-colors hover:bg-primary/5">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-secondary-900 dark:text-white">{u.name}</p>
                      <p className="text-xs text-secondary-400 dark:text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-secondary-600 dark:text-slate-300">{ROLE_LABELS[u.role] || u.role}</td>
                    <td className="px-5 py-3.5"><AdminStatusBadge user={u} /></td>
                    <td className="px-5 py-3.5 text-secondary-500 dark:text-slate-400">{formatDate(u.createdAt)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button type="button" title="Edit profile" onClick={() => openModal('edit', u)} className="rounded-lg p-2 text-secondary-500 hover:bg-primary/10 hover:text-primary dark:text-slate-400">
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        {deriveUserStatus(u) === 'suspended' ? (
                          <button type="button" title="Reactivate account" onClick={() => openModal('activate', u)} className="rounded-lg p-2 text-secondary-500 hover:bg-success/10 hover:text-success dark:text-slate-400">
                            <CheckCircle2 size={16} aria-hidden="true" />
                          </button>
                        ) : (
                          <button type="button" title="Suspend account" onClick={() => openModal('suspend', u)} className="rounded-lg p-2 text-secondary-500 hover:bg-warning/10 hover:text-warning dark:text-slate-400">
                            <Ban size={16} aria-hidden="true" />
                          </button>
                        )}
                        <button type="button" title="Change role" onClick={() => openModal('role', u)} className="rounded-lg p-2 text-secondary-500 hover:bg-accent/10 hover:text-accent-600 dark:text-slate-400">
                          <Shuffle size={16} aria-hidden="true" />
                        </button>
                        <button type="button" title="Delete account" onClick={() => openModal('delete', u)} className="rounded-lg p-2 text-secondary-500 hover:bg-danger/10 hover:text-danger dark:text-slate-400">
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
          <div className="flex items-center justify-between gap-4 border-t border-secondary-200/70 px-5 py-3.5 dark:border-white/10">
            <p className="text-xs text-secondary-400 dark:text-slate-500">
              Page {pagination.page} of {pagination.totalPages} · {pagination.total} accounts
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
      <Modal open={modal?.type === 'edit'} onClose={closeModal} title={`Edit ${modal?.user?.name || ''}`}>
        <div className="space-y-4">
          <FormField label="Full name" id="edit-name">
            <input id="edit-name" type="text" className="input-field" value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
          </FormField>
          <FormField label="Phone" id="edit-phone" hint="Optional">
            <input id="edit-phone" type="text" className="input-field" value={editForm.phone} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))} />
          </FormField>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary">{isBusy ? 'Saving…' : 'Save changes'}</button>
          </div>
        </div>
      </Modal>

      {/* Suspend */}
      <Modal open={modal?.type === 'suspend'} onClose={closeModal} title={`Suspend ${modal?.user?.name || ''}`}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">
            This account will lose access immediately and the user will be notified. You can reactivate it at any time.
          </p>
          <FormField label="Reason" id="suspend-reason" hint="Shown to the user in their notification">
            <textarea id="suspend-reason" rows={3} className="input-field" placeholder="e.g. Repeated policy violations" value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} />
          </FormField>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary !bg-warning hover:!bg-amber-600">{isBusy ? 'Suspending…' : 'Suspend account'}</button>
          </div>
        </div>
      </Modal>

      {/* Activate */}
      <Modal open={modal?.type === 'activate'} onClose={closeModal} title={`Reactivate ${modal?.user?.name || ''}`}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">
            This will lift the suspension and restore full access for this account.
          </p>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary">{isBusy ? 'Reactivating…' : 'Reactivate account'}</button>
          </div>
        </div>
      </Modal>

      {/* Change role */}
      <Modal open={modal?.type === 'role'} onClose={closeModal} title={`Change role for ${modal?.user?.name || ''}`}>
        <div className="space-y-4">
          <p className="text-sm text-secondary-600 dark:text-slate-300">
            Currently a <strong>{ROLE_LABELS[modal?.user?.role] || modal?.user?.role}</strong>. Switching roles changes
            which dashboard and permissions this account gets — NGOs and volunteers will need re-approval.
          </p>
          <FormField label="New role" id="new-role">
            <select id="new-role" className="input-field" value={newRole} onChange={(e) => setNewRole(e.target.value)}>
              {ROLE_CHANGE_OPTIONS.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
          </FormField>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
            <button type="button" disabled={isBusy || newRole === modal?.user?.role} onClick={handleConfirm} className="btn-primary">{isBusy ? 'Updating…' : 'Change role'}</button>
          </div>
        </div>
      </Modal>

      {/* Delete */}
      <Modal open={modal?.type === 'delete'} onClose={closeModal} title={`Delete ${modal?.user?.name || ''}`}>
        <div className="space-y-4">
          <Alert variant="warning">This permanently removes the account and cannot be undone.</Alert>
          {actionStatus === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
            <button type="button" disabled={isBusy} onClick={handleConfirm} className="btn-primary !bg-danger hover:!bg-red-600">{isBusy ? 'Deleting…' : 'Delete permanently'}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Users;
