import { Sparkles, Navigation, Clock, Soup, Users2, Gauge } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Modal from '../common/Modal';
import LazyImage from '../common/LazyImage';
import ExpiryCountdown from './ExpiryCountdown';
import { getFoodPlaceholderImage } from '../../utils/foodImages';

const SCORE_ROWS = [
  { key: 'distanceKm', icon: Navigation, isDistance: true },
  { key: 'expiryUrgency', icon: Clock },
  { key: 'foodQuantityScore', icon: Soup },
  { key: 'ngoDemandScore', icon: Gauge },
  { key: 'volunteerAvailabilityScore', icon: Users2 },
];

const formatDateTime = (date) =>
  date ? new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

/**
 * "View Details" panel — every figure here (distance, sub-scores, priority
 * score) is the exact same value the AI engine computed for the card; this is
 * just the expanded, explained view of it (per-signal breakdown + reason).
 */
const FoodDetailModal = ({ open, onClose, card }) => {
  const { t } = useTranslation();
  if (!card) return null;
  const { aiMatchMeta = {} } = card;
  const displayImages =
    card.images?.length > 0
      ? card.images
      : [{ url: getFoodPlaceholderImage(card.category, card.foodName) }];

  return (
    <Modal open={open} onClose={onClose} title={card.foodName} maxWidthClassName="max-w-2xl">
      <div className="space-y-5">
        <div className="flex gap-3 overflow-x-auto pb-1">
          {displayImages.map((img) => (
            <LazyImage
              key={img.url || img.publicId}
              src={img.url}
              alt={card.foodName}
              className="h-32 w-44 shrink-0 rounded-xl"
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-bold text-white">
            <Sparkles size={13} aria-hidden="true" /> {t('cards.aiPriorityScore', { score: card.priorityScore })}
          </span>
          <ExpiryCountdown expiryTime={card.expiryTime} risk={card.expiryRisk} />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-secondary-200 px-3 py-1 text-xs font-semibold text-secondary-600 dark:border-white/10 dark:text-slate-300">
            <Navigation size={13} aria-hidden="true" /> {t('cards.kmAway', { km: card.distanceKm })}
          </span>
        </div>

        {card.reason && (
          <p className="rounded-xl bg-primary/5 px-4 py-3 text-sm text-secondary-600 dark:bg-white/5 dark:text-slate-300">
            <span className="font-semibold text-secondary-900 dark:text-white">{t('cards.whyThisMatch')} </span>
            {card.reason}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('cards.quantity')}</p>
            <p className="text-sm font-medium text-secondary-700 dark:text-slate-200">
              {t('cards.quantityMeals', { quantity: `${card.quantity?.value} ${card.quantity?.unit}`, meals: card.estimatedMeals })}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('cards.categoryType')}</p>
            <p className="text-sm font-medium capitalize text-secondary-700 dark:text-slate-200">
              {card.category ? t(`donation.categories.${card.category}`, card.category.replace(/_/g, ' ')) : ''} · {card.foodType ? t(`donation.foodTypes.${card.foodType}`, card.foodType) : ''}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('cards.pickupPoint')}</p>
            <p className="text-sm font-medium text-secondary-700 dark:text-slate-200">{card.pickupLocation?.address || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('cards.posted')}</p>
            <p className="text-sm font-medium text-secondary-700 dark:text-slate-200">{formatDateTime(card.createdAt)}</p>
          </div>
        </div>

        {card.description && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('cards.description')}</p>
            <p className="mt-1 text-sm text-secondary-600 dark:text-slate-300">{card.description}</p>
          </div>
        )}

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">
            {t('cards.howScoreBuilt')}
          </p>
          <ul className="space-y-1.5">
            {SCORE_ROWS.map(({ key, icon: Icon, isDistance }) => {
              const value = isDistance ? card.distanceKm : aiMatchMeta[key];
              if (value === undefined || value === null) return null;
              return (
                <li key={key} className="flex items-center justify-between gap-3 text-sm">
                  <span className="inline-flex items-center gap-2 text-secondary-600 dark:text-slate-300">
                    <Icon size={15} className="text-primary" aria-hidden="true" /> {t(`cards.scoreRows.${key}`)}
                  </span>
                  <span className="font-semibold text-secondary-900 dark:text-white">{isDistance ? t('cards.kmAwayFormat', { km: value }) : t('cards.scoreOf100', { value })}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Modal>
  );
};

export default FoodDetailModal;
