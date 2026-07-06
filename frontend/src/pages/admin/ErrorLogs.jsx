import { Fragment, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { AlertTriangle, RefreshCw, Clock, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, ServerCrash } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { fetchErrorLogs, fetchErrorLogsSummary } from '../../store/slices/adminSlice';

const REFRESH_MS = 15000;

const formatDateTime = (date) =>
  date
    ? new Date(date).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';

const StatusPill = ({ code }) => {
  const style = code >= 500
    ? 'bg-danger/10 text-danger border-danger/30'
    : 'bg-warning/10 text-warning border-warning/30';
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold ${style}`}>
      {code || '—'}
    </span>
  );
};

const ErrorLogs = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { errorLogs, errorLogsStatus, errorLogsSummary } = useSelector((state) => state.admin);

  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState(null);
  const [lastSync, setLastSync] = useState(null);

  useEffect(() => {
    const load = () => {
      dispatch(fetchErrorLogs({ page, limit: 20 })).then(() => setLastSync(new Date()));
      dispatch(fetchErrorLogsSummary());
    };
    load();
    const interval = setInterval(load, REFRESH_MS);
    return () => clearInterval(interval);
  }, [dispatch, page]);

  const pagination = errorLogs.pagination;
  const isLoading = errorLogsStatus === 'loading' && !errorLogs.items.length;

  const chartData = (errorLogsSummary?.days || []).map((d) => ({
    ...d,
    label: new Date(d.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' }),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <AlertTriangle size={14} aria-hidden="true" /> {t('admin.errorLogsPage.eyebrow')}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('admin.errorLogsPage.heading')}</h1>
          <p className="mt-2 max-w-2xl text-sm text-secondary-500 dark:text-slate-400">
            {t('admin.errorLogsPage.subheading')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
            <RefreshCw size={12} aria-hidden="true" /> {t('admin.errorLogsPage.autoRefreshing')}
          </span>
          {lastSync && (
            <span className="inline-flex items-center gap-1.5 text-xs text-secondary-400 dark:text-slate-500">
              <Clock size={13} aria-hidden="true" /> {t('admin.errorLogsPage.synced', { time: lastSync.toLocaleTimeString() })}
            </span>
          )}
        </div>
      </div>

      {/* 7-day error volume */}
      <div className="glass-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="inline-flex items-center gap-2 text-base font-bold text-secondary-900 dark:text-white">
            <ServerCrash size={16} className="text-danger" aria-hidden="true" /> {t('admin.errorLogsPage.last7Days')}
          </h2>
          <span className="text-2xl font-extrabold text-secondary-900 dark:text-white">
            {errorLogsSummary?.totalErrors ?? 0}
          </span>
        </div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-secondary-200/60 dark:stroke-white/10" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="currentColor" className="text-secondary-400" />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="currentColor" className="text-secondary-400" />
              <Tooltip />
              <Bar dataKey="count" name={t('admin.errorLogsPage.errorsSeries')} fill="#ef4444" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="glass-card overflow-hidden p-0">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-14 w-full" />)}
          </div>
        ) : errorLogs.items.length === 0 ? (
          <div className="grid place-items-center gap-3 px-6 py-14 text-center">
            <ServerCrash size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
            <p className="text-sm text-secondary-500 dark:text-slate-400">{t('admin.errorLogsPage.noErrors')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-secondary-200/70 text-xs font-semibold uppercase tracking-wider text-secondary-400 dark:border-white/10 dark:text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">{t('admin.errorLogsPage.colTimestamp')}</th>
                  <th className="px-5 py-3.5">{t('admin.errorLogsPage.colStatus')}</th>
                  <th className="px-5 py-3.5">{t('admin.errorLogsPage.colRequest')}</th>
                  <th className="px-5 py-3.5">{t('admin.errorLogsPage.colMessage')}</th>
                  <th className="px-5 py-3.5">{t('admin.errorLogsPage.colUser')}</th>
                  <th className="px-5 py-3.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-200/70 dark:divide-white/10">
                {errorLogs.items.map((entry) => {
                  const isExpanded = expandedId === entry._id;
                  return (
                    <Fragment key={entry._id}>
                      <tr
                        className="cursor-pointer transition-colors hover:bg-primary/5"
                        onClick={() => setExpandedId(isExpanded ? null : entry._id)}
                      >
                        <td className="whitespace-nowrap px-5 py-3.5 text-secondary-500 dark:text-slate-400">
                          {formatDateTime(entry.createdAt)}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusPill code={entry.statusCode} />
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-mono text-xs font-semibold text-secondary-900 dark:text-white">{entry.method}</p>
                          <p className="max-w-[220px] truncate font-mono text-xs text-secondary-400 dark:text-slate-500">{entry.path}</p>
                        </td>
                        <td className="max-w-xs px-5 py-3.5 text-xs text-secondary-500 dark:text-slate-400">
                          <span className="line-clamp-2">{entry.message || '—'}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-secondary-700 dark:text-slate-200">{entry.userId?.name || '—'}</p>
                          <p className="text-xs capitalize text-secondary-400 dark:text-slate-500">{entry.userId?.role || ''}</p>
                        </td>
                        <td className="px-5 py-3.5 text-secondary-400">
                          {isExpanded ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-secondary-50/60 dark:bg-white/5">
                          <td colSpan={6} className="px-5 py-3.5">
                            <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all font-mono text-xs text-secondary-500 dark:text-slate-400">
                              {entry.stack || t('admin.errorLogsPage.noStackTrace')}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between gap-4 border-t border-secondary-200/70 px-5 py-3.5 dark:border-white/10">
            <p className="text-xs text-secondary-400 dark:text-slate-500">
              {t('admin.errorLogsPage.pageOf', { page: pagination.page, totalPages: pagination.totalPages, total: pagination.total })}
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

export default ErrorLogs;
