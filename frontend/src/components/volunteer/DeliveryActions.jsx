import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { CheckCircle2, PlayCircle, Truck, PackageCheck, Navigation } from 'lucide-react';
import Spinner from '../common/Spinner';
import { acceptDelivery, updateDeliveryStatus } from '../../store/slices/volunteerSlice';

// One contextual primary button drives the whole forward-only lifecycle the
// backend enforces (NEXT_DELIVERY_STATUS): Assigned -> Accepted -> Picked Up
// -> In Transit -> Delivered. Its label/verb changes per stage so the three
// named actions from the spec — Accept Delivery, Start Delivery, View Route —
// are always present without needing four separate buttons on screen at once.
const STAGE_ACTION = {
  assigned: { label: 'Accept Delivery', icon: CheckCircle2 },
  accepted: { label: 'Start Delivery', icon: PlayCircle, next: 'picked_up' },
  picked_up: { label: 'Mark In Transit', icon: Truck, next: 'on_the_way' },
  in_transit: { label: 'Mark Delivered', icon: PackageCheck, next: 'delivered' },
};

const DeliveryActions = ({ delivery, showViewRoute = true, className = '' }) => {
  const dispatch = useDispatch();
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
          {isSubmitting ? 'Working…' : action.label}
        </button>
      )}
      {showViewRoute && (
        <Link to={`/volunteer/navigation?delivery=${delivery._id}`} className="btn-secondary !px-4 !py-2.5 text-sm">
          <Navigation size={16} aria-hidden="true" />
          View Route
        </Link>
      )}
    </div>
  );
};

export default DeliveryActions;
