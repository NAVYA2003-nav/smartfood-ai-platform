import { motion } from 'framer-motion';
import { Sparkles, Navigation, Building2, CheckCircle2, Eye, Map, Phone } from 'lucide-react';
import Spinner from '../common/Spinner';
import ExpiryCountdown from './ExpiryCountdown';

const SCORE_TONE = (score) => {
  if (score >= 75) return 'bg-success/10 text-success border-success/30';
  if (score >= 50) return 'bg-primary/10 text-primary border-primary/30';
  if (score >= 25) return 'bg-warning/10 text-warning border-warning/30';
  return 'bg-secondary-200/60 text-secondary-500 border-secondary-300 dark:bg-white/5 dark:text-slate-400 dark:border-white/10';
};

/**
 * Available-food card — every number shown (distanceKm, priorityScore, the
 * sub-scores behind "reason") is the live AI match the backend computed for
 * *this* NGO against *this* donation; nothing here is placeholder data.
 */
const FoodCard = ({ card, onAccept, onViewDetails, onViewRoute, onContactDonor, accepting }) => {
  const image = card.images?.[0]?.url;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="glass-card flex flex-col gap-4 p-5 sm:flex-row sm:items-stretch"
    >
      {image ? (
        <img src={image} alt={card.foodName} className="h-40 w-full shrink-0 rounded-xl object-cover sm:h-auto sm:w-44" />
      ) : (
        <div className="grid h-40 w-full shrink-0 place-items-center rounded-xl bg-primary/5 text-primary sm:h-auto sm:w-44 dark:bg-white/5">
          <Sparkles size={28} aria-hidden="true" />
        </div>
      )}

      <div className="flex flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-secondary-900 dark:text-white">{card.foodName}</h3>
            <p className="inline-flex items-center gap-1.5 truncate text-sm text-secondary-500 dark:text-slate-400">
              <Building2 size={14} aria-hidden="true" /> {card.donor?.donorProfile?.organizationName || card.donor?.name}
            </p>
          </div>
          <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${SCORE_TONE(card.priorityScore)}`}>
            <Sparkles size={13} aria-hidden="true" /> AI score {card.priorityScore}/100
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExpiryCountdown expiryTime={card.expiryTime} risk={card.expiryRisk} />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-secondary-200 px-3 py-1 text-xs font-semibold text-secondary-600 dark:border-white/10 dark:text-slate-300">
            <Navigation size={13} aria-hidden="true" /> {card.distanceKm} km away
          </span>
          <span className="rounded-full border border-secondary-200 px-3 py-1 text-xs font-semibold capitalize text-secondary-600 dark:border-white/10 dark:text-slate-300">
            {card.quantity?.value} {card.quantity?.unit} · ~{card.estimatedMeals} meals
          </span>
          <span className="rounded-full border border-secondary-200 px-3 py-1 text-xs font-semibold capitalize text-secondary-600 dark:border-white/10 dark:text-slate-300">
            {card.category?.replace(/_/g, ' ')}
          </span>
        </div>

        {card.reason && (
          <p className="line-clamp-2 text-sm text-secondary-500 dark:text-slate-400">{card.reason}</p>
        )}

        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          <button type="button" onClick={onAccept} disabled={accepting} className="btn-primary !px-4 !py-2.5 text-sm">
            {accepting ? <Spinner size={16} /> : <CheckCircle2 size={16} aria-hidden="true" />}
            {accepting ? 'Accepting…' : 'Accept'}
          </button>
          <button type="button" onClick={onViewDetails} className="btn-secondary !px-4 !py-2.5 text-sm">
            <Eye size={16} aria-hidden="true" /> View details
          </button>
          <button type="button" onClick={onViewRoute} className="btn-secondary !px-4 !py-2.5 text-sm">
            <Map size={16} aria-hidden="true" /> View route
          </button>
          <button type="button" onClick={onContactDonor} className="btn-secondary !px-4 !py-2.5 text-sm">
            <Phone size={16} aria-hidden="true" /> Contact donor
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default FoodCard;
