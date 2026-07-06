import { Star, Navigation, Truck, Briefcase, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Spinner from '../common/Spinner';

const WORKLOAD_TONE = (count) => {
  if (count === 0) return 'bg-success/10 text-success border-success/30';
  if (count <= 2) return 'bg-warning/10 text-warning border-warning/30';
  return 'bg-danger/10 text-danger border-danger/30';
};

/**
 * Nearby-volunteer card — distanceKm/rating/currentWorkload are all computed
 * live by the backend from real geo data + the Delivery collection (no
 * fabricated stand-ins), so an NGO can pick based on genuine signal.
 */
const VolunteerCard = ({ volunteer, onAssign, assigning, assignDisabled }) => {
  const { t } = useTranslation();
  return (
  <div className="glass-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex min-w-0 items-center gap-3">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-base font-bold text-white">
        {volunteer.name?.charAt(0)?.toUpperCase() || 'V'}
      </span>
      <div className="min-w-0">
        <p className="truncate text-base font-bold text-secondary-900 dark:text-white">{volunteer.name}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-secondary-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Navigation size={13} aria-hidden="true" /> {t('cards.volunteerDistanceKm', { km: volunteer.distanceKm })}
          </span>
          <span className="inline-flex items-center gap-1">
            <Star size={13} className="text-warning" aria-hidden="true" /> {(volunteer.rating?.toFixed?.(1) ?? volunteer.rating) || t('cards.newRating')}
          </span>
          {volunteer.vehicleType && (
            <span className="inline-flex items-center gap-1 capitalize">
              <Truck size={13} aria-hidden="true" /> {volunteer.vehicleType}
            </span>
          )}
        </div>
      </div>
    </div>

    <div className="flex flex-wrap items-center gap-2.5">
      <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${WORKLOAD_TONE(volunteer.currentWorkload)}`}>
        <Briefcase size={13} aria-hidden="true" />
        {t('cards.activeDelivery', { count: volunteer.currentWorkload })}
      </span>
      {onAssign && (
        <button
          type="button"
          onClick={onAssign}
          disabled={assigning || assignDisabled}
          className="btn-primary !px-4 !py-2.5 text-sm"
        >
          {assigning ? <Spinner size={16} /> : <CheckCircle2 size={16} aria-hidden="true" />}
          {assigning ? t('cards.assigning') : t('cards.assign')}
        </button>
      )}
    </div>
  </div>
  );
};

export default VolunteerCard;
