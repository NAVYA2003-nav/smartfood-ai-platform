import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ClipboardList, ChevronLeft, ChevronRight, ArrowRight, Soup, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import StatusBadge from '../../components/dashboard/StatusBadge';
import { fetchRequests } from '../../store/slices/ngoSlice';

const CATEGORY_VALUES = ['', 'cooked_meals', 'bakery', 'produce', 'packaged', 'dairy', 'beverages', 'other'];

const STATUS_FILTER_VALUES = ['', 'ngo_assigned', 'volunteer_assigned', 'picked_up', 'in_transit', 'delivered', 'cancelled', 'expired'];

const formatDate = (date) =>
  new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const Requests = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { items, pagination } = useSelector((state) => state.ngo.requests);
  const requestsStatus = useSelector((state) => state.ngo.requestsStatus);
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const params = { page, limit: 8 };
    if (statusFilter) params.status = statusFilter;
    if (categoryFilter) params.category = categoryFilter;
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    dispatch(fetchRequests(params));
  }, [dispatch, page, statusFilter, categoryFilter, debouncedSearch]);

  const handleStatusFilter = useCallback((val) => { setStatusFilter(val); setPage(1); }, []);
  const handleCategoryFilter = useCallback((val) => { setCategoryFilter(val); setPage(1); }, []);

  const isLoading = requestsStatus === 'loading';

  const statusFilterLabel = (value) => {
    if (!value) return t('ngoRequestsPage.all');
    if (value === 'ngo_assigned') return t('ngoRequestsPage.accepted');
    return t(`donation.status.${value}`, value);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <ClipboardList size={14} aria-hidden="true" /> {t('ngoRequestsPage.eyebrow')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('ngoRequestsPage.heading')}</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          {t('ngoRequestsPage.subheading')}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-400 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder={t('ngoRequestsPage.searchPlaceholder')}
              className="input-field w-full pl-9"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => handleCategoryFilter(e.target.value)}
            className="input-field sm:w-44"
            aria-label={t('ngoRequestsPage.filterByCategory')}
          >
            {CATEGORY_VALUES.map((v) => <option key={v} value={v}>{v ? t(`donation.categories.${v}`) : t('ngoRequestsPage.allCategories')}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTER_VALUES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => handleStatusFilter(value)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === value
                  ? 'border-primary bg-primary text-white'
                  : 'border-secondary-200 bg-white/50 text-secondary-500 hover:border-primary/40 hover:text-primary dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-400'
              }`}
            >
              {statusFilterLabel(value)}
            </button>
          ))}
        </div>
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
              {statusFilter ? t('ngoRequestsPage.noMatchFilter') : t('ngoRequestsPage.noneAccepted')}
            </p>
            <Link to="/ngo/available-food" className="btn-primary !px-5 !py-2.5 text-sm">
              <Soup size={16} aria-hidden="true" /> {t('ngoRequestsPage.browseAvailableFood')}
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((request) => (
              <li key={request._id}>
                <Link
                  to={`/ngo/requests/${request._id}`}
                  className="flex flex-col gap-3 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-4 transition-colors hover:border-primary/40 hover:bg-primary/5 dark:border-white/10 dark:bg-white/[0.02] dark:hover:bg-white/[0.05] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{request.foodName}</p>
                    <p className="mt-0.5 text-xs text-secondary-400 dark:text-slate-500">
                      {t('ngoRequestsPage.quantityMealsFrom', {
                        quantity: `${request.quantity?.value} ${request.quantity?.unit}`,
                        meals: request.estimatedMeals,
                        donor: request.donor?.donorProfile?.organizationName || request.donor?.name,
                        date: formatDate(request.updatedAt),
                      })}
                    </p>
                    {request.assignedVolunteer && (
                      <p className="mt-0.5 truncate text-xs text-secondary-400 dark:text-slate-500">
                        {t('ngoRequestsPage.volunteerColon', { name: request.assignedVolunteer.name })}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <StatusBadge status={request.status} />
                    <ArrowRight size={16} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={pagination.page <= 1}
            className="btn-secondary !px-4 !py-2 text-sm disabled:opacity-40"
          >
            <ChevronLeft size={16} aria-hidden="true" /> {t('ngoRequestsPage.previous')}
          </button>
          <p className="text-sm text-secondary-500 dark:text-slate-400">
            {t('ngoRequestsPage.pageOf', { page: pagination.page, totalPages: pagination.totalPages, total: pagination.total })}
          </p>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
            disabled={pagination.page >= pagination.totalPages}
            className="btn-secondary !px-4 !py-2 text-sm disabled:opacity-40"
          >
            {t('ngoRequestsPage.next')} <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};

export default Requests;
