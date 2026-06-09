import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Search, ScrollText, ChevronLeft, ChevronRight, RefreshCw, Clock } from 'lucide-react';
import { fetchAuditLogs } from '../../store/slices/adminSlice';

const AUDIT_ACTIONS = [
  { value: '', label: 'All actions' },
  { value: 'user_updated', label: 'User Updated' },
  { value: 'user_suspended', label: 'User Suspended' },
  { value: 'user_activated', label: 'User Activated' },
  { value: 'user_deleted', label: 'User Deleted' },
  { value: 'user_role_changed', label: 'Role Changed' },
  { value: 'ngo_approved', label: 'NGO Approved' },
  { value: 'ngo_rejected', label: 'NGO Rejected' },
  { value: 'ngo_verified', label: 'NGO Verified' },
  { value: 'volunteer_assigned', label: 'Volunteer Assigned' },
  { value: 'donation_status_changed', label: 'Donation Status Changed' },
  { value: 'delivery_status_changed', label: 'Delivery Status Changed' },
  { value: 'report_exported', label: 'Report Exported' },
  { value: 'admin_login', label: 'Admin Login' },
];

const ENTITY_TYPES = [
  { value: '', label: 'All entities' },
  { value: 'user', label: 'User' },
  { value: 'donor', label: 'Donor' },
  { value: 'ngo', label: 'NGO' },
  { value: 'volunteer', label: 'Volunteer' },
  { value: 'donation', label: 'Donation' },
  { value: 'delivery', label: 'Delivery' },
  { value: 'report', label: 'Report' },
  { value: 'system', label: 'System' },
];

const ACTION_STYLES = {
  user_suspended: 'bg-warning/10 text-warning border-warning/30',
  user_deleted: 'bg-danger/10 text-danger border-danger/30',
  user_activated: 'bg-success/10 text-success border-success/30',
  ngo_approved: 'bg-success/10 text-success border-success/30',
  ngo_rejected: 'bg-danger/10 text-danger border-danger/30',
  report_exported: 'bg-accent/10 text-accent-600 dark:text-accent-300 border-accent/30',
};

const ACTION_LABEL = Object.fromEntries(AUDIT_ACTIONS.slice(1).map((a) => [a.value, a.label]));

const ActionPill = ({ action }) => {
  const style = ACTION_STYLES[action] || 'bg-secondary-200/60 text-secondary-500 border-secondary-300 dark:bg-white/5 dark:text-slate-400 dark:border-white/10';
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${style}`}>
      {ACTION_LABEL[action] || action.replace(/_/g, ' ')}
    </span>
  );
};

const formatDateTime = (date) =>
  date
    ? new Date(date).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';

const AuditLogs = () => {
  const dispatch = useDispatch();
  const { auditLogs, auditLogsStatus } = useSelector((state) => state.admin);

  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [page, setPage] = useState(1);
  const [lastSync, setLastSync] = useState(null);

  const load = () => {
    dispatch(
      fetchAuditLogs({
        page,
        limit: 20,
        search: search.trim() || undefined,
        action: action || undefined,
        entityType: entityType || undefined,
      })
    ).then(() => setLastSync(new Date()));
  };

  useEffect(() => {
    const handle = setTimeout(load, 350);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, action, entityType, page]);

  const pagination = auditLogs.pagination;
  const isLoading = auditLogsStatus === 'loading' && !auditLogs.items.length;

  const handleReset = () => {
    setSearch('');
    setAction('');
    setEntityType('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <ScrollText size={14} aria-hidden="true" /> Audit Logs
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Platform activity trail</h1>
          <p className="mt-2 max-w-2xl text-sm text-secondary-500 dark:text-slate-400">
            Every admin action — NGO approvals, account suspensions, role changes, report exports and more — is
            recorded here with the actor, timestamp and a before/after snapshot.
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
            placeholder="Search actor, entity or message…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select className="input-field !w-auto" value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }}>
          {AUDIT_ACTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
        </select>
        <select className="input-field !w-auto" value={entityType} onChange={(e) => { setEntityType(e.target.value); setPage(1); }}>
          {ENTITY_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        {(search || action || entityType) && (
          <button type="button" onClick={handleReset} className="text-sm font-semibold text-primary hover:underline">
            Clear filters
          </button>
        )}
        {lastSync && (
          <span className="inline-flex items-center gap-1.5 text-xs text-secondary-400 dark:text-slate-500">
            <Clock size={13} aria-hidden="true" /> Synced {lastSync.toLocaleTimeString()}
          </span>
        )}
      </div>

      <div className="glass-card overflow-hidden p-0">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-14 w-full" />)}
          </div>
        ) : auditLogs.items.length === 0 ? (
          <div className="grid place-items-center gap-3 px-6 py-14 text-center">
            <ScrollText size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
            <p className="text-sm text-secondary-500 dark:text-slate-400">No audit log entries match these filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-secondary-200/70 text-xs font-semibold uppercase tracking-wider text-secondary-400 dark:border-white/10 dark:text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Timestamp</th>
                  <th className="px-5 py-3.5">Actor</th>
                  <th className="px-5 py-3.5">Action</th>
                  <th className="px-5 py-3.5">Entity</th>
                  <th className="px-5 py-3.5">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-200/70 dark:divide-white/10">
                {auditLogs.items.map((entry) => (
                  <tr key={entry._id} className="transition-colors hover:bg-primary/5">
                    <td className="whitespace-nowrap px-5 py-3.5 text-secondary-500 dark:text-slate-400">
                      {formatDateTime(entry.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-secondary-900 dark:text-white">
                        {entry.actor?.name || entry.actorName || '—'}
                      </p>
                      <p className="text-xs capitalize text-secondary-400 dark:text-slate-500">
                        {entry.actor?.role || entry.actorRole || '—'}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <ActionPill action={entry.action} />
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-secondary-700 dark:text-slate-200">{entry.entityLabel || '—'}</p>
                      <p className="text-xs capitalize text-secondary-400 dark:text-slate-500">{entry.entityType}</p>
                    </td>
                    <td className="max-w-xs px-5 py-3.5 text-xs text-secondary-500 dark:text-slate-400">
                      <span className="line-clamp-2">{entry.message || '—'}</span>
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
              Page {pagination.page} of {pagination.totalPages} · {pagination.total} entries
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="grid h-8 w-8 place-items-center rounded-lg border border-secondary-200 text-secondary-500 disabled:opacity-40 dark:border-white/10 dark:text-slate-400"
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="grid h-8 w-8 place-items-center rounded-lg border border-secondary-200 text-secondary-500 disabled:opacity-40 dark:border-white/10 dark:text-slate-400"
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditLogs;
