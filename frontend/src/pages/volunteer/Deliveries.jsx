import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Truck, ChevronLeft, ChevronRight, Star } from 'lucide-react';
import DeliveryCard from '../../components/volunteer/DeliveryCard';
import RatingModal from '../../components/common/RatingModal';
import { fetchDeliveries } from '../../store/slices/volunteerSlice';

const FILTERS = [
  { key: 'active', tKey: 'volunteer.filters.active' },
  { key: 'all', tKey: 'common.all' },
  { key: 'assigned', tKey: 'volunteer.stageLabel.assigned' },
  { key: 'picked_up', tKey: 'volunteer.stageLabel.picked_up' },
  { key: 'on_the_way', tKey: 'volunteer.stageLabel.in_transit' },
  { key: 'delivered', tKey: 'volunteer.stageLabel.delivered' },
  { key: 'cancelled', tKey: 'volunteer.stageLabel.cancelled' },
];

const Deliveries = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { deliveries, deliveriesStatus } = useSelector((state) => state.volunteer);
  const [filter, setFilter] = useState('active');
  const [page, setPage] = useState(1);
  const [ratingModal, setRatingModal] = useState(null); // { deliveryId, type, targetName }
  const [ratedDeliveries, setRatedDeliveries] = useState({});

  const handleRated = (deliveryId, ratingType) => {
    setRatedDeliveries((prev) => ({
      ...prev,
      [deliveryId]: { ...(prev[deliveryId] || {}), [ratingType]: true },
    }));
  };

  const handleFilterChange = (key) => {
    setFilter(key);
    setPage(1);
  };

  useEffect(() => {
    const params = { page, limit: 10 };
    if (filter !== 'all') params.status = filter;
    dispatch(fetchDeliveries(params));
  }, [dispatch, filter, page]);

  const items = deliveries.items;
  const { pagination } = deliveries;
  const isLoading = deliveriesStatus === 'loading' && !items.length;

  return (
    <div className="space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <Truck size={14} aria-hidden="true" /> {t('volunteer.deliveries')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('volunteerDeliveriesPage.heading')}</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          {t('volunteerDeliveriesPage.subheading')}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map(({ key, tKey }) => (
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
            {t(tKey)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-52 w-full rounded-xl" />)}</div>
      ) : items.length === 0 ? (
        <div className="glass-card grid place-items-center gap-3 px-6 py-16 text-center">
          <Truck size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
          <p className="text-sm text-secondary-500 dark:text-slate-400">
            {filter === 'all' ? t('volunteerDeliveriesPage.noneAssigned') : t('volunteerDeliveriesPage.noneOfFilter', { filter: t(FILTERS.find((f) => f.key === filter)?.tKey) })}
          </p>
        </div>
      ) : (
        <>
        <div className="space-y-4">
          {items.map((delivery) => (
            <div key={delivery._id} className="space-y-2">
              <DeliveryCard delivery={delivery} />
              {delivery.stage === 'delivered' && (
                <div className="flex gap-2 px-1">
                  {!ratedDeliveries[delivery._id]?.volunteer_rates_donor && (
                    <button
                      type="button"
                      onClick={() => setRatingModal({ deliveryId: delivery._id, type: 'volunteer_rates_donor', targetName: delivery.donor?.name || t('volunteerDeliveriesPage.theDonor') })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-yellow-300/50 bg-yellow-50/80 px-3 py-1 text-xs font-semibold text-yellow-700 hover:bg-yellow-100 dark:border-yellow-700/30 dark:bg-yellow-900/20 dark:text-yellow-400"
                    >
                      <Star size={11} aria-hidden="true" /> {t('volunteerDeliveriesPage.rateDonor')}
                    </button>
                  )}
                  {!ratedDeliveries[delivery._id]?.volunteer_rates_ngo && (
                    <button
                      type="button"
                      onClick={() => setRatingModal({ deliveryId: delivery._id, type: 'volunteer_rates_ngo', targetName: delivery.ngo?.name || t('volunteerDeliveriesPage.theNgo') })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-blue-300/50 bg-blue-50/80 px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-700/30 dark:bg-blue-900/20 dark:text-blue-400"
                    >
                      <Star size={11} aria-hidden="true" /> {t('volunteerDeliveriesPage.rateNgo')}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
        {ratingModal && (
          <RatingModal
            isOpen={!!ratingModal}
            onClose={() => setRatingModal(null)}
            deliveryId={ratingModal.deliveryId}
            ratingType={ratingModal.type}
            targetName={ratingModal.targetName}
            onSubmit={() => { handleRated(ratingModal.deliveryId, ratingModal.type); setRatingModal(null); }}
          />
        )}
        </>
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

export default Deliveries;
