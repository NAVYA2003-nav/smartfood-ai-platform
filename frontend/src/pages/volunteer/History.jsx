import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { History as HistoryIcon, ChevronLeft, ChevronRight, Soup, MapPin, Building2, Star, Navigation, CalendarCheck, Calendar } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import StageBadge from '../../components/volunteer/StageBadge';
import { fetchHistory } from '../../store/slices/volunteerSlice';

const FILTER_KEYS = ['all', 'delivered', 'cancelled'];

const formatDate = (date) =>
  date ? new Date(date).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

const formatQuantity = (foodItem) => {
  if (!foodItem?.quantity?.value) return null;
  return `${foodItem.quantity.value} ${foodItem.quantity.unit || ''}`.trim();
};

const HistoryPage = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { history, historyStatus } = useSelector((state) => state.volunteer);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const handleFilterChange = (key) => {
    setFilter(key);
    setPage(1);
  };

  const handleDateChange = (from, to) => {
    setDateFrom(from);
    setDateTo(to);
    setPage(1);
  };

  useEffect(() => {
    const params = { page, limit: 10 };
    if (filter !== 'all') params.status = filter;
    if (dateFrom) params.dateFrom = dateFrom;
    if (dateTo) params.dateTo = dateTo;
    dispatch(fetchHistory(params));
  }, [dispatch, filter, page, dateFrom, dateTo]);

  const items = history.items;
  const { pagination } = history;
  const isLoading = historyStatus === 'loading' && !items.length;

  return (
    <div className="space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <HistoryIcon size={14} aria-hidden="true" /> {t('volunteerHistoryPage.eyebrow')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('volunteerHistoryPage.heading')}</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          {t('volunteerHistoryPage.subheading')}
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex flex-wrap gap-2">
          {FILTER_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleFilterChange(key)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                filter === key
                  ? 'border-primary bg-primary text-white shadow-glow'
                  : 'border-secondary-200 text-secondary-600 hover:border-primary/40 hover:text-primary dark:border-white/10 dark:text-slate-300'
              }`}
            >
              {t(`volunteerHistoryPage.filters.${key}`)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Calendar size={15} className="shrink-0 text-secondary-400" aria-hidden="true" />
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => handleDateChange(e.target.value, dateTo)}
            className="input-field !py-1.5 !text-xs"
            aria-label={t('volunteerHistoryPage.dateFrom')}
          />
          <span className="text-secondary-400">–</span>
          <input
            type="date"
            value={dateTo}
            min={dateFrom || undefined}
            onChange={(e) => handleDateChange(dateFrom, e.target.value)}
            className="input-field !py-1.5 !text-xs"
            aria-label={t('volunteerHistoryPage.dateTo')}
          />
          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => handleDateChange('', '')}
              className="text-xs font-medium text-primary hover:underline"
            >
              {t('volunteerHistoryPage.clear')}
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-40 w-full rounded-xl" />)}</div>
      ) : items.length === 0 ? (
        <div className="glass-card grid place-items-center gap-3 px-6 py-16 text-center">
          <HistoryIcon size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
          <p className="text-sm text-secondary-500 dark:text-slate-400">
            {filter === 'all' ? t('volunteerHistoryPage.noneCompleted') : t('volunteerHistoryPage.noneOfStatus', { status: t(`volunteerHistoryPage.filters.${filter}`) })}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((d) => {
            const quantity = formatQuantity(d.foodItem);
            return (
              <div key={d._id} className="glass-card flex flex-col gap-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-white">
                      <Soup size={20} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-secondary-900 dark:text-white">{d.foodItem?.foodName || t('cards.delivery')}</p>
                      <p className="truncate text-xs text-secondary-400 dark:text-slate-500">
                        {[quantity, d.foodItem?.estimatedMeals ? `~${d.foodItem.estimatedMeals} meals` : null].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <StageBadge stage={d.stage} label={d.stageLabel} />
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary-400 dark:text-slate-500">
                      <CalendarCheck size={12} aria-hidden="true" /> {formatDate(d.completedAt)}
                    </span>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex items-start gap-2.5 rounded-xl border border-secondary-200/70 bg-white/40 px-3.5 py-3 dark:border-white/10 dark:bg-white/[0.02]">
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><MapPin size={14} aria-hidden="true" /></span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('volunteerHistoryPage.donor')}</p>
                      <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{d.donor?.name || '—'}</p>
                      <p className="truncate text-xs text-secondary-500 dark:text-slate-400">{d.pickupAddress || t('cards.addressNotSet')}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 rounded-xl border border-secondary-200/70 bg-white/40 px-3.5 py-3 dark:border-white/10 dark:bg-white/[0.02]">
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent-600 dark:text-accent-300"><Building2 size={14} aria-hidden="true" /></span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('volunteerHistoryPage.ngo')}</p>
                      <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{d.ngo?.name || '—'}</p>
                      <p className="truncate text-xs text-secondary-500 dark:text-slate-400">{d.dropAddress || t('cards.addressNotSet')}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-secondary-200 px-2.5 py-1 font-semibold text-secondary-600 dark:border-white/10 dark:text-slate-300">
                    <Navigation size={12} aria-hidden="true" /> {t('volunteerHistoryPage.distanceKm', { km: d.distanceKm })}
                  </span>
                  {d.rating ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-2.5 py-1 font-semibold text-warning">
                      <Star size={12} className="fill-current" aria-hidden="true" /> {t('volunteerHistoryPage.scoreOf5', { score: d.rating.score })}
                      {d.rating.feedback && <span className="font-normal opacity-80">— "{d.rating.feedback}"</span>}
                    </span>
                  ) : d.stage === 'delivered' ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-secondary-200 px-2.5 py-1 font-medium text-secondary-400 dark:border-white/10 dark:text-slate-500">
                      <Star size={12} aria-hidden="true" /> {t('volunteerHistoryPage.awaitingRating')}
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-secondary-200/70 pt-4 dark:border-white/10">
          <p className="text-xs text-secondary-400 dark:text-slate-500">
            {t('volunteerHistoryPage.pageOfTotal', { page: pagination.page, totalPages: pagination.totalPages, total: pagination.total })}
          </p>
          <div className="flex gap-2">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="btn-secondary !px-3 !py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40">
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))} className="btn-secondary !px-3 !py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40">
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoryPage;
