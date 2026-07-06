import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Soup, Plus, ChevronLeft, ChevronRight, ArrowRight, ClipboardList, Search, X, MessageSquareText } from 'lucide-react';
import StatusBadge from '../../components/dashboard/StatusBadge';
import RatingStars from '../../components/common/RatingStars';
import { fetchMyDonations } from '../../store/slices/donationSlice';
import { getMyGivenRatings } from '../../services/ratingService';

const STATUS_FILTER_VALUES = ['', 'pending', 'ngo_assigned', 'volunteer_assigned', 'picked_up', 'in_transit', 'delivered', 'cancelled', 'expired'];

const formatDate = (date) =>
  new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const formatDayHeading = (date) =>
  new Date(date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

const groupByDay = (items) => {
  const groups = [];
  let currentKey = null;
  items.forEach((item) => {
    const key = new Date(item.createdAt).toDateString();
    if (key !== currentKey) {
      groups.push({ key, date: item.createdAt, items: [] });
      currentKey = key;
    }
    groups[groups.length - 1].items.push(item);
  });
  return groups;
};

const FeedbackGivenList = () => {
  const { t } = useTranslation();
  const [ratings, setRatings] = useState([]);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    getMyGivenRatings()
      .then((res) => { setRatings(res?.data?.ratings || []); setStatus('succeeded'); })
      .catch(() => setStatus('failed'));
  }, []);

  if (status === 'loading') {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-16 w-full" />)}
      </div>
    );
  }

  if (!ratings.length) {
    return (
      <div className="grid place-items-center gap-3 rounded-xl border border-dashed border-secondary-200 px-6 py-14 text-center dark:border-white/10">
        <MessageSquareText size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
        <p className="text-sm text-secondary-500 dark:text-slate-400">{t('donation.noFeedbackGiven')}</p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {ratings.map((r, i) => (
        <li key={`${r.deliveryId}-${r.field}-${i}`} className="flex flex-col gap-2 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-secondary-900 dark:text-white">
              {t('donation.feedbackGivenTo', { name: r.target?.name || t(`donation.the_${r.targetLabel}`, r.targetLabel) })}
            </p>
            {r.feedback && <p className="mt-0.5 truncate text-xs text-secondary-500 dark:text-slate-400">"{r.feedback}"</p>}
            <p className="mt-0.5 text-xs text-secondary-400 dark:text-slate-500">{formatDate(r.ratedAt)}</p>
          </div>
          <RatingStars value={r.score} readonly size="sm" />
        </li>
      ))}
    </ul>
  );
};

const MyDonations = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { items, pagination, status } = useSelector((state) => state.donations);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState('history'); // 'history' | 'feedback'

  const STATUS_FILTERS = STATUS_FILTER_VALUES.map((value) => ({
    value,
    label: value ? t(`donation.status.${value}`) : t('common.all'),
  }));

  useEffect(() => {
    if (tab !== 'history') return;
    const handle = setTimeout(() => {
      dispatch(fetchMyDonations({
        page, limit: 8,
        status: statusFilter || undefined,
        search: search.trim() || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      }));
    }, 300);
    return () => clearTimeout(handle);
  }, [dispatch, page, statusFilter, search, dateFrom, dateTo, tab]);

  const isLoading = status === 'loading';
  const dayGroups = groupByDay(items);
  const hasFilters = search || dateFrom || dateTo;

  const clearFilters = () => { setSearch(''); setDateFrom(''); setDateTo(''); setPage(1); };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <ClipboardList size={14} aria-hidden="true" /> {t('donor.myDonations')}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('donor.donationHistory')}</h1>
          <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">{t('donor.donationHistorySubtitle')}</p>
        </div>
        <Link to="/donor/donate" className="btn-primary shrink-0">
          <Plus size={18} aria-hidden="true" /> {t('donor.donateFoodBtn')}
        </Link>
      </div>

      <div className="flex gap-2 border-b border-secondary-200/70 dark:border-white/10">
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`px-4 py-2.5 text-sm font-semibold transition-colors ${tab === 'history' ? 'border-b-2 border-primary text-primary' : 'text-secondary-500 dark:text-slate-400'}`}
        >
          {t('donation.timelineTab')}
        </button>
        <button
          type="button"
          onClick={() => setTab('feedback')}
          className={`px-4 py-2.5 text-sm font-semibold transition-colors ${tab === 'feedback' ? 'border-b-2 border-primary text-primary' : 'text-secondary-500 dark:text-slate-400'}`}
        >
          {t('donation.feedbackGivenTab')}
        </button>
      </div>

      {tab === 'feedback' ? (
        <div className="glass-card p-6">
          <FeedbackGivenList />
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => { setStatusFilter(filter.value); setPage(1); }}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === filter.value
                    ? 'border-primary bg-primary text-white'
                    : 'border-secondary-200 bg-white/50 text-secondary-500 hover:border-primary/40 hover:text-primary dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-400'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary-400 dark:text-slate-500" aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder={t('donation.searchPlaceholder')}
                className="input-field w-full !pl-10"
              />
            </div>
            <input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} className="input-field" aria-label={t('donation.dateFrom')} />
            <input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} className="input-field" aria-label={t('donation.dateTo')} />
            {hasFilters && (
              <button type="button" onClick={clearFilters} className="btn-secondary !px-3 !py-2 text-xs gap-1">
                <X size={14} aria-hidden="true" /> {t('donation.clear')}
              </button>
            )}
          </div>

          <div className="glass-card p-6">
            {isLoading && !items.length ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-20 w-full" />)}
              </div>
            ) : items.length === 0 ? (
              <div className="grid place-items-center gap-3 rounded-xl border border-dashed border-secondary-200 px-6 py-14 text-center dark:border-white/10">
                <Soup size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
                <p className="text-sm text-secondary-500 dark:text-slate-400">
                  {statusFilter || hasFilters ? t('donation.noDonations') : t('donation.noDonationsHint')}
                </p>
                <Link to="/donor/donate" className="btn-primary !px-5 !py-2.5 text-sm">
                  <Plus size={16} aria-hidden="true" /> {t('donor.donateFoodBtn')}
                </Link>
              </div>
            ) : (
              <div className="space-y-8">
                {dayGroups.map((group) => (
                  <div key={group.key} className="relative pl-6">
                    <div className="absolute bottom-0 left-[7px] top-6 w-px bg-secondary-200 dark:bg-white/10" aria-hidden="true" />
                    <p className="mb-3 text-xs font-bold uppercase tracking-widest text-secondary-400 dark:text-slate-500">
                      {formatDayHeading(group.date)}
                    </p>
                    <ul className="space-y-3">
                      {group.items.map((donation) => (
                        <li key={donation._id} className="relative">
                          <span className="absolute -left-6 top-5 h-2.5 w-2.5 rounded-full border-2 border-primary bg-white dark:bg-surface-dark" aria-hidden="true" />
                          <Link
                            to={`/donor/donations/${donation._id}`}
                            className="flex flex-col gap-3 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-4 transition-colors hover:border-primary/40 hover:bg-primary/5 dark:border-white/10 dark:bg-white/[0.02] dark:hover:bg-white/[0.05] sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{donation.foodName}</p>
                              <p className="mt-0.5 text-xs text-secondary-400 dark:text-slate-500">
                                {donation.quantity?.value} {donation.quantity?.unit} · {t(`donation.categories.${donation.category}`, donation.category?.replace('_', ' '))} · {t('donation.submittedOn', { date: formatDate(donation.createdAt) })}
                              </p>
                              {donation.pickupLocation?.address && (
                                <p className="mt-0.5 truncate text-xs text-secondary-400 dark:text-slate-500">{donation.pickupLocation.address}</p>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center gap-3">
                              <StatusBadge status={donation.status} />
                              <ArrowRight size={16} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {pagination.totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between border-t border-secondary-200/70 pt-4 dark:border-white/10">
                <p className="text-xs text-secondary-400 dark:text-slate-500">
                  {t('donor.paginationSummary', { page: pagination.page, totalPages: pagination.totalPages, total: pagination.total })}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="btn-secondary !px-3 !py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    className="btn-secondary !px-3 !py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default MyDonations;
