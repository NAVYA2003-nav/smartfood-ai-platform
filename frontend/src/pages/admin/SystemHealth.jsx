import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Activity, Database, Server, Radio, MemoryStick, Cpu, Clock, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { fetchSystemHealth } from '../../store/slices/adminSlice';

const REFRESH_MS = 10000;

const formatUptime = (seconds) => {
  if (!seconds) return '—';
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${s}s`;
};

const StatusIndicator = ({ status }) => {
  const ok = status === 'operational' || status === 'connected';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${ok ? 'border-success/30 bg-success/10 text-success' : 'border-danger/30 bg-danger/10 text-danger'}`}>
      {ok ? <CheckCircle2 size={13} aria-hidden="true" /> : <AlertCircle size={13} aria-hidden="true" />}
      {ok ? 'Operational' : status || 'Unknown'}
    </span>
  );
};

const MeterBar = ({ percent, colorClass = 'bg-primary' }) => (
  <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary-200/60 dark:bg-white/10">
    <div
      className={`h-full rounded-full transition-all duration-500 ${colorClass} ${percent > 90 ? '!bg-danger' : percent > 70 ? '!bg-warning' : ''}`}
      style={{ width: `${Math.min(100, percent || 0)}%` }}
    />
  </div>
);

const MetricRow = ({ label, value }) => (
  <div className="flex items-center justify-between gap-4 py-1.5">
    <span className="text-sm text-secondary-500 dark:text-slate-400">{label}</span>
    <span className="text-sm font-semibold text-secondary-900 dark:text-white">{value}</span>
  </div>
);

const SystemHealth = () => {
  const dispatch = useDispatch();
  const { systemHealth, systemHealthStatus } = useSelector((state) => state.admin);

  useEffect(() => {
    const load = () => dispatch(fetchSystemHealth());
    load();
    const interval = setInterval(load, REFRESH_MS);
    return () => clearInterval(interval);
  }, [dispatch]);

  const h = systemHealth;
  const isLoading = systemHealthStatus === 'loading' && !h;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <Activity size={14} aria-hidden="true" /> System Health
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Infrastructure status</h1>
          <p className="mt-2 max-w-2xl text-sm text-secondary-500 dark:text-slate-400">
            Live metrics read directly from the running Node.js process and operating system. Refreshes automatically every 10 seconds.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
            <RefreshCw size={12} aria-hidden="true" /> Auto-refreshing
          </span>
          {h?.timestamp && (
            <span className="inline-flex items-center gap-1.5 text-xs text-secondary-400 dark:text-slate-500">
              <Clock size={13} aria-hidden="true" /> {new Date(h.timestamp).toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}
        </div>
      ) : (
        <>
          {/* Service status cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="glass-card flex flex-col gap-3 p-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-secondary-900 dark:text-white">
                  <Database size={16} className="text-primary" aria-hidden="true" /> MongoDB
                </span>
                <StatusIndicator status={h?.mongo?.status} />
              </div>
              <div className="space-y-1">
                <MetricRow label="Host" value={h?.mongo?.host || '—'} />
                <MetricRow label="Database" value={h?.mongo?.name || '—'} />
              </div>
            </div>

            <div className="glass-card flex flex-col gap-3 p-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-secondary-900 dark:text-white">
                  <Server size={16} className="text-accent-600 dark:text-accent-300" aria-hidden="true" /> API Server
                </span>
                <StatusIndicator status={h?.api?.status} />
              </div>
              <div className="space-y-1">
                <MetricRow label="Uptime" value={formatUptime(h?.uptimeSeconds)} />
                <MetricRow label="Process uptime" value={formatUptime(h?.api?.uptimeSeconds)} />
              </div>
            </div>

            <div className="glass-card flex flex-col gap-3 p-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-secondary-900 dark:text-white">
                  <Radio size={16} className="text-violet-500" aria-hidden="true" /> Socket.io
                </span>
                <StatusIndicator status={h?.socket?.status} />
              </div>
              <div className="space-y-1">
                <MetricRow label="Connected clients" value={h?.socket?.connectedClients ?? '—'} />
              </div>
            </div>
          </div>

          {/* Memory */}
          <div className="glass-card p-6">
            <h2 className="mb-4 inline-flex items-center gap-2 text-base font-bold text-secondary-900 dark:text-white">
              <MemoryStick size={16} className="text-primary" aria-hidden="true" /> Memory
            </h2>
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-secondary-500 dark:text-slate-400">System memory used</span>
                  <span className="font-bold text-secondary-900 dark:text-white">{h?.memory?.systemUsedPercent ?? 0}%</span>
                </div>
                <MeterBar percent={h?.memory?.systemUsedPercent} />
                <p className="text-xs text-secondary-400 dark:text-slate-500">
                  {h?.memory?.systemFreeMB ?? 0} MB free of {h?.memory?.systemTotalMB ?? 0} MB total
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-secondary-500 dark:text-slate-400">Heap used</span>
                  <span className="font-bold text-secondary-900 dark:text-white">
                    {h?.memory?.heapUsedMB ?? 0} / {h?.memory?.heapTotalMB ?? 0} MB
                  </span>
                </div>
                <MeterBar
                  percent={h?.memory?.heapTotalMB ? Math.round((h.memory.heapUsedMB / h.memory.heapTotalMB) * 100) : 0}
                  colorClass="bg-accent"
                />
                <p className="text-xs text-secondary-400 dark:text-slate-500">RSS: {h?.memory?.rssMB ?? 0} MB</p>
              </div>
            </div>
          </div>

          {/* CPU */}
          <div className="glass-card p-6">
            <h2 className="mb-4 inline-flex items-center gap-2 text-base font-bold text-secondary-900 dark:text-white">
              <Cpu size={16} className="text-success" aria-hidden="true" /> CPU
            </h2>
            <div className="grid gap-5 sm:grid-cols-4">
              <div className="rounded-xl border border-secondary-200/70 p-4 text-center dark:border-white/10">
                <p className="text-2xl font-extrabold text-secondary-900 dark:text-white">{h?.cpu?.cores ?? '—'}</p>
                <p className="mt-1 text-xs uppercase tracking-wide text-secondary-400 dark:text-slate-500">Cores</p>
              </div>
              {[
                { label: '1 min avg', value: h?.cpu?.loadAvg1m },
                { label: '5 min avg', value: h?.cpu?.loadAvg5m },
                { label: '15 min avg', value: h?.cpu?.loadAvg15m },
              ].map(({ label, value }) => (
                <div key={label} className="space-y-2 rounded-xl border border-secondary-200/70 p-4 dark:border-white/10">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-secondary-500 dark:text-slate-400">{label}</span>
                    <span className="font-bold text-secondary-900 dark:text-white">{value ?? 0}</span>
                  </div>
                  <MeterBar
                    percent={h?.cpu?.cores ? Math.min(100, Math.round(((value ?? 0) / h.cpu.cores) * 100)) : 0}
                    colorClass="bg-success"
                  />
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default SystemHealth;
