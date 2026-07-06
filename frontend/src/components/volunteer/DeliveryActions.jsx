import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, PlayCircle, Truck, PackageCheck, Navigation } from 'lucide-react';
import Spinner from '../common/Spinner';
import { acceptDelivery, updateDeliveryStatus } from '../../store/slices/volunteerSlice';

const STAGE_ACTION = {
  assigned: { tKey: 'dashboard.acceptDelivery', icon: CheckCircle2 },
  accepted: { tKey: 'dashboard.startDelivery', icon: PlayCircle, next: 'picked_up' },
  picked_up: { tKey: 'dashboard.startDelivery', icon: Truck, next: 'on_the_way' },
  in_transit: { tKey: 'dashboard.completeDelivery', icon: PackageCheck, next: 'delivered' },
};

const DeliveryActions = ({ delivery, showViewRoute = true, className = '' }) => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const action = STAGE_ACTION[delivery.stage];
  const Icon = action?.icon;

  const handlePrimary = async () => {
    if (!action || isSubmitting) return;
    setIsSubmitting(true);
    if (delivery.stage === 'assigned') {
      await dispatch(acceptDelivery(delivery._id));
    } else if (action.next) {
      await dispatch(updateDeliveryStatus({ id: delivery._id, status: action.next }));
    }
    setIsSubmitting(false);
  };

  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      {action && (
        <button type="button" onClick={handlePrimary} disabled={isSubmitting} className="btn-primary !px-4 !py-2.5 text-sm">
          {isSubmitting ? <Spinner size={16} /> : <Icon size={16} aria-hidden="true" />}
          {isSubmitting ? t('common.loading') : t(action.tKey)}
        </button>
      )}
      {showViewRoute && (
        <Link to={`/volunteer/navigation?delivery=${delivery._id}`} className="btn-secondary !px-4 !py-2.5 text-sm">
          <Navigation size={16} aria-hidden="true" />
          {t('dashboard.liveTracking')}
        </Link>
      )}
    </div>
  );
};

export default DeliveryActions;
