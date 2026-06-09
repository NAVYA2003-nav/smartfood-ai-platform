import { useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, Cell,
} from 'recharts';
import {
  Brain,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Activity,
  Flame,
  TrendingUp,
  Trash2,
  Truck,
  Route,
  Loader2,
  Database,
} from 'lucide-react';
import Alert from '../../components/common/Alert';
import {
  fetchAiModels,
  fetchHungerPredictions,
  fetchDemandForecast,
  fetchWasteRisk,
  fetchDeliveryEta,
  fetchRouteOptimization,
  trainAiModel,
  clearTrainFeedback,
} from '../../store/slices/aiSlice';

// ── Small helpers ─────────────────────────────────────────────────────────────

const formatDate = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const riskColor = (score) => {
  if (score >= 70) return '#ef4444';
  if (score >= 40) return '#f59e0b';
  return '#22c55e';
};

const MODEL_ICONS = {
  hunger_prediction: Flame,
  demand_forecast: TrendingUp,
  waste_risk: Trash2,
  delivery_eta: Truck,
  route_optimization: Route,
};

const STATUS_CONFIG = {
  trained: { color: 'text-success bg-success/10', icon: CheckCircle2, label: 'Trained' },
  training: { color: 'text-primary bg-primary/10', icon: Loader2, label: 'Training…' },
  failed: { color: 'text-danger bg-danger/10', icon: XCircle, label: 'Failed' },
  untrained: { color: 'text-secondary-400 bg-secondary-100 dark:bg-white/5 dark:text-slate-400', icon: Clock, label: 'Untrained' },
};

// ── Sub-components ────────────────────────────────────────────────────────────

const SectionHeading = ({ icon: Icon, children }) => (
  <h2 className="flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
    <Icon size={18} className="text-primary" aria-hidden="true" />
    {children}
  </h2>
);

const StatPill = ({ label, value, sub }) => (
  <div className="glass-card px-5 py-4 text-center">
    <p className="text-2xl font-extrabold text-secondary-900 dark:text-white">{value ?? '—'}</p>
    <p className="mt-0.5 text-xs font-semibold uppercase tracking-widest text-secondary-400 dark:text-slate-500">{label}</p>
    {sub && <p className="mt-1 text-[11px] text-secondary-400 dark:text-slate-500">{sub}</p>}
  </div>
);

const EmptyState = ({ message = 'No data yet — run a training pass first.' }) => (
  <div className="flex flex-col items-center gap-3 py-10 text-center">
    <Database size={28} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
    <p className="text-sm text-secondary-400 dark:text-slate-500">{message}</p>
  </div>
);

// ── Model Card ────────────────────────────────────────────────────────────────

const ModelCard = ({ model, onTrain, isTraining }) => {
  const cfg = STATUS_CONFIG[model.status] || STATUS_CONFIG.untrained;
  const StatusIcon = cfg.icon;
  const ModelIcon = MODEL_ICONS[model.modelId] || Brain;

  return (
    <div className="glass-card space-y-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10">
            <ModelIcon size={20} className="text-primary" aria-hidden="true" />
          </span>
          <div>
            <p className="font-bold text-secondary-900 dark:text-white">{model.displayName}</p>
            <p className="mt-0.5 text-xs text-secondary-400 dark:text-slate-500 line-clamp-2">{model.description || '—'}</p>
          </div>
        </div>
        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${cfg.color}`}>
          <StatusIcon size={12} className={model.status === 'training' ? 'animate-spin' : ''} aria-hidden="true" />
          {cfg.label}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3 rounded-xl border border-secondary-200/70 bg-white/30 p-3 text-center dark:border-white/10 dark:bg-white/[0.02]">
        <div>
          <p className="text-base font-extrabold text-secondary-900 dark:text-white">
            {model.accuracy ? `${model.accuracy}%` : '—'}
          </p>
          <p className="text-[10px] uppercase tracking-wide text-secondary-400 dark:text-slate-500">Accuracy</p>
        </div>
        <div>
          <p className="text-base font-extrabold text-secondary-900 dark:text-white">
            {model.dataPointsUsed ?? '—'}
          </p>
          <p className="text-[10px] uppercase tracking-wide text-secondary-400 dark:text-slate-500">Data pts</p>
        </div>
        <div>
          <p className="text-base font-extrabold text-secondary-900 dark:text-white">
            v{model.version ?? 1}
          </p>
          <p className="text-[10px] uppercase tracking-wide text-secondary-400 dark:text-slate-500">Version</p>
        </div>
      </div>

      {model.lastTrainedAt && (
        <p className="text-xs text-secondary-400 dark:text-slate-500">
          Last trained: {formatDate(model.lastTrainedAt)}
          {model.trainingDurationMs && ` · ${(model.trainingDurationMs / 1000).toFixed(1)}s`}
        </p>
      )}

      <button
        type="button"
        disabled={isTraining}
        onClick={() => onTrain(model.modelId)}
        className="btn-primary w-full justify-center"
      >
        {isTraining ? (
          <>
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            Training…
          </>
        ) : (
          <>
            <RefreshCw size={14} aria-hidden="true" />
            {model.status === 'trained' ? 'Retrain' : 'Train'}
          </>
        )}
      </button>
    </div>
  );
};

// ── Main page ─────────────────────────────────────────────────────────────────

const AiCenter = () => {
  const dispatch = useDispatch();
  const {
    models, modelsStatus,
    trainStatus, trainMessage, trainError, trainingModelId,
    hungerPredictions, hungerStatus,
    demandForecast, demandOverallDaily, demandStatus,
    wasteRisk, wasteRiskSummary, wasteStatus,
    etaModel, etaActivePredictions, etaStatus,
    routeModel, routeStatus,
  } = useSelector((state) => state.ai);

  const loadAll = useCallback(() => {
    dispatch(fetchAiModels());
    dispatch(fetchHungerPredictions());
    dispatch(fetchDemandForecast());
    dispatch(fetchWasteRisk());
    dispatch(fetchDeliveryEta());
    dispatch(fetchRouteOptimization());
  }, [dispatch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (trainStatus !== 'succeeded') return;
    // Refresh all data after any training completes
    const handle = setTimeout(() => {
      loadAll();
      dispatch(clearTrainFeedback());
    }, 1200);
    return () => clearTimeout(handle);
  }, [trainStatus, loadAll, dispatch]);

  const handleTrain = (modelId) => {
    dispatch(trainAiModel(modelId));
  };

  const isTrainingId = (id) => trainingModelId === id && trainStatus === 'loading';

  // ── Derived chart data ──────────────────────────────────────────────────────

  const hungerChartData = hungerPredictions
    .slice(0, 12)
    .map((p) => ({ name: p.regionLabel, riskScore: p.riskScore, meals: p.predictedMealsNeeded }));

  const demandChartData = (demandOverallDaily || []).map((d) => ({
    date: d.date ? d.date.slice(5) : '',
    total: d.total,
  }));

  const wasteChartData = (wasteRisk || [])
    .slice(0, 10)
    .map((w) => ({ name: w.foodName?.slice(0, 18), risk: w.wasteRiskScore }));

  const etaSpeedDist = etaModel?.metrics?.speedDistribution
    ? Object.entries(etaModel.metrics.speedDistribution).map(([k, v]) => ({ range: k, count: v }))
    : [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <Brain size={14} aria-hidden="true" /> AI Intelligence Platform
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">
            AI Operations Centre
          </h1>
          <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
            Train and monitor all five AI engines. Charts update automatically after each training pass.
          </p>
        </div>
        <button type="button" onClick={loadAll} className="btn-secondary shrink-0">
          <RefreshCw size={15} aria-hidden="true" /> Refresh all
        </button>
      </div>

      {trainStatus === 'succeeded' && trainMessage && <Alert variant="success">{trainMessage}</Alert>}
      {trainStatus === 'failed' && trainError && <Alert variant="error">{trainError}</Alert>}

      {/* ── Model Management ─────────────────────────────────────────────── */}
      <section className="space-y-4">
        <SectionHeading icon={Activity}>Model Management</SectionHeading>
        {modelsStatus === 'loading' && models.length === 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton h-52 rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {models.map((m) => (
              <ModelCard key={m.modelId} model={m} onTrain={handleTrain} isTraining={isTrainingId(m.modelId)} />
            ))}
          </div>
        )}
      </section>

      {/* ── Hunger Predictions ──────────────────────────────────────────── */}
      <section className="space-y-4">
        <SectionHeading icon={Flame}>Hunger Predictions — Risk by Region</SectionHeading>
        <div className="glass-card p-5">
          {hungerStatus === 'loading' ? (
            <div className="skeleton h-48 w-full" />
          ) : hungerChartData.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              <div className="mb-4 flex flex-wrap gap-3">
                <StatPill label="Regions analysed" value={hungerPredictions.length} />
                <StatPill
                  label="High risk"
                  value={hungerPredictions.filter((p) => p.riskScore >= 70).length}
                  sub="risk ≥ 70"
                />
                <StatPill
                  label="Rising demand"
                  value={hungerPredictions.filter((p) => p.demandTrend === 'rising').length}
                  sub="trend = rising"
                />
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={hungerChartData} margin={{ top: 4, right: 16, left: 0, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-30} textAnchor="end" interval={0} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v, n) => [v, n === 'riskScore' ? 'Risk Score' : 'Predicted Meals']} />
                  <Legend />
                  <Bar dataKey="riskScore" name="Risk Score" radius={[4, 4, 0, 0]}>
                    {hungerChartData.map((entry, i) => (
                      <Cell key={i} fill={riskColor(entry.riskScore)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </>
          )}
        </div>
      </section>

      {/* ── Demand Forecast ─────────────────────────────────────────────── */}
      <section className="space-y-4">
        <SectionHeading icon={TrendingUp}>Demand Forecast — Next 7 Days</SectionHeading>
        <div className="glass-card p-5">
          {demandStatus === 'loading' ? (
            <div className="skeleton h-48 w-full" />
          ) : demandChartData.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              <div className="mb-4 flex flex-wrap gap-3">
                <StatPill label="Categories modelled" value={Object.keys(demandForecast || {}).length} />
                {demandChartData.length > 0 && (
                  <StatPill
                    label="Peak day"
                    value={demandChartData.reduce((a, b) => (b.total > a.total ? b : a), demandChartData[0]).date}
                    sub="highest total forecast"
                  />
                )}
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={demandChartData} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="total"
                    name="Total meals forecast"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
              {/* Category breakdown */}
              {Object.keys(demandForecast || {}).length > 0 && (
                <div className="mt-5">
                  <p className="mb-3 text-sm font-semibold text-secondary-700 dark:text-slate-300">Category breakdown (7-day forecast)</p>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {Object.entries(demandForecast).map(([cat, data]) => (
                      <div key={cat} className="rounded-xl border border-secondary-200/70 bg-white/30 p-3 dark:border-white/10 dark:bg-white/[0.02]">
                        <p className="text-xs font-semibold capitalize text-secondary-700 dark:text-slate-300">
                          {cat.replace(/_/g, ' ')}
                        </p>
                        <p className="mt-1 text-xl font-extrabold text-secondary-900 dark:text-white">
                          {data.daily?.reduce((a, d) => a + d.predicted, 0) ?? 0}
                          <span className="ml-1 text-xs font-normal text-secondary-400">meals</span>
                        </p>
                        <p className={`mt-0.5 text-[11px] font-semibold ${data.slope > 0 ? 'text-success' : data.slope < 0 ? 'text-danger' : 'text-secondary-400'}`}>
                          {data.slope > 0 ? '↑ rising' : data.slope < 0 ? '↓ declining' : '→ stable'}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* ── Waste Risk ──────────────────────────────────────────────────── */}
      <section className="space-y-4">
        <SectionHeading icon={Trash2}>Food Waste Risk — Active Donations</SectionHeading>
        <div className="glass-card p-5">
          {wasteStatus === 'loading' ? (
            <div className="skeleton h-48 w-full" />
          ) : wasteRisk.length === 0 ? (
            <EmptyState message="No active donations at risk right now." />
          ) : (
            <>
              <div className="mb-4 flex flex-wrap gap-3">
                <StatPill label="Total assessed" value={wasteRiskSummary?.total ?? wasteRisk.length} />
                <StatPill label="Critical (≥85)" value={wasteRiskSummary?.critical ?? 0} sub="priority delivery" />
                <StatPill label="High (≥65)" value={wasteRiskSummary?.high ?? 0} sub="assign immediately" />
                <StatPill label="Medium (≥45)" value={wasteRiskSummary?.medium ?? 0} sub="assign soon" />
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={wasteChartData} layout="vertical" margin={{ top: 4, right: 30, left: 60, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={60} />
                  <Tooltip formatter={(v) => [`${v}%`, 'Waste Risk']} />
                  <Bar dataKey="risk" name="Waste Risk Score" radius={[0, 4, 4, 0]}>
                    {wasteChartData.map((entry, i) => (
                      <Cell key={i} fill={riskColor(entry.risk)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>

              {/* Top at-risk table */}
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-secondary-200/70 text-xs font-semibold uppercase tracking-wider text-secondary-400 dark:border-white/10 dark:text-slate-500">
                      <th className="pb-2 pr-4">Food</th>
                      <th className="pb-2 pr-4">Category</th>
                      <th className="pb-2 pr-4">Expires in</th>
                      <th className="pb-2 pr-4">Risk</th>
                      <th className="pb-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-secondary-200/70 dark:divide-white/10">
                    {wasteRisk.slice(0, 8).map((w) => (
                      <tr key={w.donationId} className="hover:bg-primary/5">
                        <td className="py-2 pr-4 font-medium text-secondary-900 dark:text-white">{w.foodName}</td>
                        <td className="py-2 pr-4 text-xs capitalize text-secondary-500 dark:text-slate-400">{w.category?.replace(/_/g, ' ')}</td>
                        <td className="py-2 pr-4 text-xs text-secondary-500 dark:text-slate-400">
                          {w.hoursToExpiry < 1 ? '<1h' : `${w.hoursToExpiry}h`}
                        </td>
                        <td className="py-2 pr-4">
                          <span style={{ color: riskColor(w.wasteRiskScore) }} className="font-bold">
                            {w.wasteRiskScore}%
                          </span>
                        </td>
                        <td className="py-2 text-xs font-semibold capitalize text-primary">
                          {w.recommendation?.replace(/_/g, ' ') || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </section>

      {/* ── Delivery ETA + Route Optimization ─────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* ETA */}
        <section className="space-y-4">
          <SectionHeading icon={Truck}>Delivery ETA Model</SectionHeading>
          <div className="glass-card space-y-4 p-5">
            {etaStatus === 'loading' ? (
              <div className="skeleton h-32 w-full" />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <StatPill label="Accuracy" value={etaModel?.accuracy ? `${etaModel.accuracy}%` : '—'} />
                  <StatPill label="Deliveries analysed" value={etaModel?.dataPointsUsed ?? '—'} />
                  <StatPill label="Avg speed" value={etaModel?.metrics?.avgSpeedKmh ? `${etaModel.metrics.avgSpeedKmh} km/h` : '—'} />
                  <StatPill label="Avg error" value={etaModel?.metrics?.avgAbsoluteErrorMin ? `${etaModel.metrics.avgAbsoluteErrorMin} min` : '—'} />
                </div>

                {etaSpeedDist.length > 0 && (
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={etaSpeedDist} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="range" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v) => [v, 'Deliveries']} />
                      <Bar dataKey="count" name="Deliveries" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}

                {etaActivePredictions.length > 0 && (
                  <div>
                    <p className="mb-2 text-sm font-semibold text-secondary-700 dark:text-slate-300">Active delivery predictions</p>
                    <ul className="space-y-1.5">
                      {etaActivePredictions.slice(0, 5).map((p) => (
                        <li key={p.deliveryId} className="flex items-center justify-between rounded-lg border border-secondary-200/70 px-3 py-2 text-sm dark:border-white/10">
                          <span className="truncate text-secondary-700 dark:text-slate-300">{p.foodName}</span>
                          <span className="ml-3 shrink-0 font-semibold text-primary">
                            {p.estimatedTransitMin != null ? `~${p.estimatedTransitMin} min` : '—'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {etaStatus === 'succeeded' && !etaModel && (
                  <EmptyState message="Train the Delivery ETA model first." />
                )}
              </>
            )}
          </div>
        </section>

        {/* Route Optimization */}
        <section className="space-y-4">
          <SectionHeading icon={Route}>Route Optimization Model</SectionHeading>
          <div className="glass-card space-y-4 p-5">
            {routeStatus === 'loading' ? (
              <div className="skeleton h-32 w-full" />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <StatPill label="Efficiency" value={routeModel?.accuracy ? `${routeModel.accuracy}%` : '—'} />
                  <StatPill label="Deliveries analysed" value={routeModel?.dataPointsUsed ?? '—'} />
                  <StatPill
                    label="Avg distance saved"
                    value={routeModel?.metrics?.avgDistanceSavedKm != null ? `${routeModel.metrics.avgDistanceSavedKm} km` : '—'}
                  />
                  <StatPill
                    label="Avg time saved"
                    value={routeModel?.metrics?.avgTimeSavedMin != null ? `${routeModel.metrics.avgTimeSavedMin} min` : '—'}
                  />
                </div>

                <div className="rounded-xl border border-secondary-200/70 bg-white/30 p-4 dark:border-white/10 dark:bg-white/[0.02]">
                  <p className="text-sm font-semibold text-secondary-700 dark:text-slate-300">Algorithm</p>
                  <p className="mt-1 text-sm text-secondary-500 dark:text-slate-400">
                    Nearest-neighbour greedy TSP — starts from the volunteer's current location and
                    greedily picks the closest unvisited pickup stop. Produces routes within &lt;20% of
                    optimal for typical delivery sets of 2–8 stops.
                  </p>
                </div>

                {routeStatus === 'succeeded' && !routeModel && (
                  <EmptyState message="Train the Route Optimization model first." />
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default AiCenter;
