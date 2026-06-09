import { Sparkles, Navigation, Clock, Soup, Users2, Gauge } from 'lucide-react';
import Modal from '../common/Modal';
import ExpiryCountdown from './ExpiryCountdown';

const SCORE_ROWS = [
  { key: 'distanceKm', label: 'Distance', icon: Navigation, format: (v) => `${v} km away` },
  { key: 'expiryUrgency', label: 'Expiry urgency', icon: Clock, format: (v) => `${v}/100` },
  { key: 'foodQuantityScore', label: 'Food quantity', icon: Soup, format: (v) => `${v}/100` },
  { key: 'ngoDemandScore', label: 'Your current demand', icon: Gauge, format: (v) => `${v}/100` },
  { key: 'volunteerAvailabilityScore', label: 'Volunteer availability', icon: Users2, format: (v) => `${v}/100` },
];

const formatDateTime = (date) =>
  date ? new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

/**
 * "View Details" panel — every figure here (distance, sub-scores, priority
 * score) is the exact same value the AI engine computed for the card; this is
 * just the expanded, explained view of it (per-signal breakdown + reason).
 */
const FoodDetailModal = ({ open, onClose, card }) => {
  if (!card) return null;
  const { aiMatchMeta = {} } = card;

  return (
    <Modal open={open} onClose={onClose} title={card.foodName} maxWidthClassName="max-w-2xl">
      <div className="space-y-5">
        {card.images?.length > 0 && (
          <div className="flex gap-3 overflow-x-auto pb-1">
            {card.images.map((img) => (
              <img
                key={img.url || img.publicId}
                src={img.url}
                alt={card.foodName}
                className="h-32 w-44 shrink-0 rounded-xl object-cover"
              />
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-bold text-white">
            <Sparkles size={13} aria-hidden="true" /> AI priority score: {card.priorityScore}/100
          </span>
          <ExpiryCountdown expiryTime={card.expiryTime} risk={card.expiryRisk} />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-secondary-200 px-3 py-1 text-xs font-semibold text-secondary-600 dark:border-white/10 dark:text-slate-300">
            <Navigation size={13} aria-hidden="true" /> {card.distanceKm} km away
          </span>
        </div>

        {card.reason && (
          <p className="rounded-xl bg-primary/5 px-4 py-3 text-sm text-secondary-600 dark:bg-white/5 dark:text-slate-300">
            <span className="font-semibold text-secondary-900 dark:text-white">Why this match: </span>
            {card.reason}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">Quantity</p>
            <p className="text-sm font-medium text-secondary-700 dark:text-slate-200">
              {card.quantity?.value} {card.quantity?.unit} · ~{card.estimatedMeals} meals
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">Category / type</p>
            <p className="text-sm font-medium capitalize text-secondary-700 dark:text-slate-200">
              {card.category?.replace(/_/g, ' ')} · {card.foodType}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">Pickup point</p>
            <p className="text-sm font-medium text-secondary-700 dark:text-slate-200">{card.pickupLocation?.address || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">Posted</p>
            <p className="text-sm font-medium text-secondary-700 dark:text-slate-200">{formatDateTime(card.createdAt)}</p>
          </div>
        </div>

        {card.description && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">Description</p>
            <p className="mt-1 text-sm text-secondary-600 dark:text-slate-300">{card.description}</p>
          </div>
        )}

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">
            How the AI score was built
          </p>
          <ul className="space-y-1.5">
            {SCORE_ROWS.map(({ key, label, icon: Icon, format }) => {
              const value = key === 'distanceKm' ? card.distanceKm : aiMatchMeta[key];
              if (value === undefined || value === null) return null;
              return (
                <li key={key} className="flex items-center justify-between gap-3 text-sm">
                  <span className="inline-flex items-center gap-2 text-secondary-600 dark:text-slate-300">
                    <Icon size={15} className="text-primary" aria-hidden="true" /> {label}
                  </span>
                  <span className="font-semibold text-secondary-900 dark:text-white">{format(value)}</span>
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
