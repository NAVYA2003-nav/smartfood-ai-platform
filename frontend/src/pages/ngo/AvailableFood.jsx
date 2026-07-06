import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Soup, ChevronLeft, ChevronRight, Filter, MapPin } from 'lucide-react';
import Alert from '../../components/common/Alert';
import FoodCard from '../../components/ngo/FoodCard';
import FoodDetailModal from '../../components/ngo/FoodDetailModal';
import RouteMapModal from '../../components/ngo/RouteMapModal';
import ContactDonorModal from '../../components/ngo/ContactDonorModal';
import { fetchAvailableFood, acceptDonation, clearNgoFeedback } from '../../store/slices/ngoSlice';


const MAX_DISTANCES = [10, 25, 50, 100, 200];

const AvailableFood = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { user } = useSelector((state) => state.auth);

  const CATEGORIES = [
    { value: '', label: t('common.filter') },
    { value: 'cooked_meals', label: t('donation.categories.cooked_meals') },
    { value: 'bakery', label: t('donation.categories.bakery') },
    { value: 'produce', label: t('donation.categories.produce') },
    { value: 'packaged', label: t('donation.categories.packaged') },
    { value: 'dairy', label: t('donation.categories.dairy') },
    { value: 'beverages', label: t('donation.categories.beverages') },
    { value: 'other', label: t('donation.categories.other') },
  ];
  const FOOD_TYPES = [
    { value: '', label: t('common.filter') },
    { value: 'veg', label: t('donation.foodTypes.veg') },
    { value: 'non_veg', label: t('donation.foodTypes.non_veg') },
    { value: 'vegan', label: t('donation.foodTypes.vegan') },
    { value: 'mixed', label: t('donation.foodTypes.mixed') },
  ];
  const { availableFood, availableFoodStatus, actionStatus, actionMessage, actionError } = useSelector((state) => state.ngo);

  const [filters, setFilters] = useState({ category: '', foodType: '', maxDistance: 50 });
  const [page, setPage] = useState(1);
  const [acceptingId, setAcceptingId] = useState(null);
  const [detailCard, setDetailCard] = useState(null);
  const [routeCard, setRouteCard] = useState(null);
  const [contactCard, setContactCard] = useState(null);

  useEffect(() => {
    dispatch(
      fetchAvailableFood({
        page,
        limit: 10,
        maxDistance: filters.maxDistance,
        ...(filters.category && { category: filters.category }),
        ...(filters.foodType && { foodType: filters.foodType }),
      })
    );
  }, [dispatch, page, filters]);

  useEffect(() => () => dispatch(clearNgoFeedback()), [dispatch]);

  const hasLocation = useMemo(
    () => Array.isArray(user?.location?.coordinates) && user.location.coordinates.some((c) => c !== 0),
    [user]
  );

  const updateFilter = (key) => (e) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const handleAccept = async (card) => {
    setAcceptingId(card._id);
    dispatch(clearNgoFeedback());
    await dispatch(acceptDonation(card._id));
    setAcceptingId(null);
  };

  const { items, pagination } = availableFood;
  const isLoading = availableFoodStatus === 'loading' && !items.length;

  if (!hasLocation) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="glass-card grid place-items-center gap-3 px-6 py-14 text-center">
          <MapPin size={36} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
          <h1 className="text-xl font-bold text-secondary-900 dark:text-white">{t('ngoVolunteersPage.setLocationFirst')}</h1>
          <p className="max-w-sm text-sm text-secondary-500 dark:text-slate-400">
            {t('ngoAvailableFoodPage.noLocationHint')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <Soup size={14} aria-hidden="true" /> {t('ngo.availableFood')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">
          {t('ngoAvailableFoodPage.heading')}
        </h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          {t('ngoAvailableFoodPage.subheading')}
        </p>
      </div>

      {actionError && <Alert variant="error">{actionError}</Alert>}
      {actionMessage && actionStatus.accept === 'succeeded' && <Alert variant="success">{actionMessage}</Alert>}

      <div className="glass-card flex flex-wrap items-center gap-3 p-4">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary-500 dark:text-slate-400">
          <Filter size={15} aria-hidden="true" /> {t('common.filter')}
        </span>
        <select className="input-field !w-auto" value={filters.category} onChange={updateFilter('category')}>
          {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        <select className="input-field !w-auto" value={filters.foodType} onChange={updateFilter('foodType')}>
          {FOOD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <select className="input-field !w-auto" value={filters.maxDistance} onChange={updateFilter('maxDistance')}>
          {MAX_DISTANCES.map((d) => <option key={d} value={d}>{t('ngoVolunteersPage.withinKm', { km: d })}</option>)}
        </select>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-44 w-full rounded-2xl" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="glass-card grid place-items-center gap-3 px-6 py-14 text-center">
          <Soup size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
          <p className="text-sm text-secondary-500 dark:text-slate-400">
            {t('ngoAvailableFoodPage.noResults')}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((card) => (
            <FoodCard
              key={card._id}
              card={card}
              accepting={acceptingId === card._id && actionStatus.accept === 'loading'}
              onAccept={() => handleAccept(card)}
              onViewDetails={() => setDetailCard(card)}
              onViewRoute={() => setRouteCard(card)}
              onContactDonor={() => setContactCard(card)}
            />
          ))}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={pagination.page <= 1}
            className="btn-secondary !px-4 !py-2 text-sm disabled:opacity-40"
          >
            <ChevronLeft size={16} aria-hidden="true" /> {t('common.previous')}
          </button>
          <p className="text-sm text-secondary-500 dark:text-slate-400">
            {t('ngoAvailableFoodPage.pageOfTotal', { page: pagination.page, totalPages: pagination.totalPages, total: pagination.total })}
          </p>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
            disabled={pagination.page >= pagination.totalPages}
            className="btn-secondary !px-4 !py-2 text-sm disabled:opacity-40"
          >
            {t('common.next')} <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}

      <FoodDetailModal open={!!detailCard} onClose={() => setDetailCard(null)} card={detailCard} />
      <RouteMapModal
        open={!!routeCard}
        onClose={() => setRouteCard(null)}
        pickupLocation={routeCard?.pickupLocation}
        ngoLocation={user?.location}
        distanceKm={routeCard?.distanceKm}
        foodName={routeCard?.foodName}
      />
      <ContactDonorModal
        open={!!contactCard}
        onClose={() => setContactCard(null)}
        donor={contactCard?.donor}
        foodName={contactCard?.foodName}
      />
    </div>
  );
};

export default AvailableFood;
