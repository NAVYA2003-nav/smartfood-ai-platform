import { Soup, Building2, MapPin, Navigation, Clock, Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import StageBadge from './StageBadge';
import PriorityBadge from './PriorityBadge';
import DeliveryActions from './DeliveryActions';

const formatQuantity = (foodItem) => {
  if (!foodItem?.quantity?.value) return null;
  return `${foodItem.quantity.value} ${foodItem.quantity.unit || ''}`.trim();
};

/**
 * One real Delivery, exactly as the backend's `toDeliveryCard` shapes it —
 * Donor / NGO / Food Item / Pickup & Drop addresses / Distance / ETA / Priority,
 * plus the contextual Accept / Start / View Route actions for this stage.
 */
const DeliveryCard = ({ delivery, actions = true }) => {
  const { t } = useTranslation();
  const { foodItem, donor, ngo, pickupAddress, dropAddress, distanceKm, etaMinutes, priority, stage, stageLabel } = delivery;
  const quantity = formatQuantity(foodItem);

  return (
    <div className="glass-card flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-white">
            <Soup size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-secondary-900 dark:text-white">{foodItem?.foodName || t('cards.delivery')}</p>
            <p className="truncate text-xs text-secondary-400 dark:text-slate-500">
              {[quantity, foodItem?.estimatedMeals ? `~${foodItem.estimatedMeals} meals` : null].filter(Boolean).join(' · ') || '—'}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <StageBadge stage={stage} label={stageLabel} />
          <PriorityBadge priority={priority} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex items-start gap-2.5 rounded-xl border border-secondary-200/70 bg-white/40 px-3.5 py-3 dark:border-white/10 dark:bg-white/[0.02]">
          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <MapPin size={14} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('cards.pickupDonor')}</p>
            <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{donor?.name || '—'}</p>
            <p className="truncate text-xs text-secondary-500 dark:text-slate-400">{pickupAddress || t('cards.addressNotSet')}</p>
            {donor?.phone && (
              <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-secondary-400 dark:text-slate-500">
                <Phone size={11} aria-hidden="true" /> {donor.phone}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-secondary-200/70 bg-white/40 px-3.5 py-3 dark:border-white/10 dark:bg-white/[0.02]">
          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent-600 dark:text-accent-300">
            <Building2 size={14} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('cards.dropoffNgo')}</p>
            <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{ngo?.name || '—'}</p>
            <p className="truncate text-xs text-secondary-500 dark:text-slate-400">{dropAddress || t('cards.addressNotSet')}</p>
            {ngo?.phone && (
              <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-secondary-400 dark:text-slate-500">
                <Phone size={11} aria-hidden="true" /> {ngo.phone}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-secondary-200 px-2.5 py-1 font-semibold text-secondary-600 dark:border-white/10 dark:text-slate-300">
          <Navigation size={12} aria-hidden="true" /> {t('cards.distanceKm', { km: distanceKm })}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-secondary-200 px-2.5 py-1 font-semibold text-secondary-600 dark:border-white/10 dark:text-slate-300">
          <Clock size={12} aria-hidden="true" /> {t('cards.etaMinutes', { minutes: etaMinutes })}
        </span>
      </div>

      {actions && <DeliveryActions delivery={delivery} />}
    </div>
  );
};

export default DeliveryCard;
