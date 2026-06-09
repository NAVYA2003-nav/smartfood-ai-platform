import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import { ArrowLeft, MapPin, Clock, Soup, Utensils, Image as ImageIcon, XCircle } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import StatusBadge from '../../components/dashboard/StatusBadge';
import StatusTimeline from '../../components/dashboard/StatusTimeline';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import { fetchDonation, cancelDonation, clearCurrentDonation, clearDonationFeedback } from '../../store/slices/donationSlice';

const formatDate = (date) =>
  date ? new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/api\/?$/, '');

const resolveImageUrl = (url) => (url?.startsWith('http') ? url : `${API_ORIGIN}${url}`);

const DonationDetail = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { current, currentStatus, actionStatus, actionError, actionMessage } = useSelector((state) => state.donations);
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  useEffect(() => {
    dispatch(fetchDonation(id));
    return () => {
      dispatch(clearCurrentDonation());
      dispatch(clearDonationFeedback());
    };
  }, [dispatch, id]);

  if (currentStatus === 'loading' || !current) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-48" />
        <div className="skeleton h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const coords = current.pickupLocation?.coordinates;
  const mapCenter = coords ? { lat: coords[1], lng: coords[0] } : null;
  const canCancel = current.status === 'pending';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <button
        type="button"
        onClick={() => navigate('/donor/donations')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary-500 hover:text-primary dark:text-slate-400"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Back to my donations
      </button>

      {actionError && <Alert variant="error">{actionError}</Alert>}
      {actionMessage && actionStatus.cancel === 'succeeded' && <Alert variant="success">{actionMessage}</Alert>}

      <div className="glass-card space-y-5 p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <h1 className="text-2xl font-extrabold text-secondary-900 dark:text-white">{current.foodName}</h1>
            <p className="mt-1 text-sm text-secondary-400 dark:text-slate-500">Submitted {formatDate(current.createdAt)}</p>
          </div>
          <StatusBadge status={current.status} />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.02]">
            <Soup size={18} className="text-primary" aria-hidden="true" />
            <div>
              <p className="text-xs text-secondary-400 dark:text-slate-500">Quantity</p>
              <p className="text-sm font-semibold text-secondary-900 dark:text-white">{current.quantity?.value} {current.quantity?.unit}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.02]">
            <Utensils size={18} className="text-accent-600 dark:text-accent-300" aria-hidden="true" />
            <div>
              <p className="text-xs text-secondary-400 dark:text-slate-500">Estimated meals</p>
              <p className="text-sm font-semibold text-secondary-900 dark:text-white">{current.estimatedMeals ?? '—'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.02]">
            <Clock size={18} className="text-warning" aria-hidden="true" />
            <div>
              <p className="text-xs text-secondary-400 dark:text-slate-500">Pickup by</p>
              <p className="text-sm font-semibold text-secondary-900 dark:text-white">{formatDate(current.expiryTime)}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full border border-secondary-200 bg-white/50 px-3 py-1 font-medium capitalize text-secondary-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-400">
            {current.category?.replace('_', ' ')}
          </span>
          <span className="rounded-full border border-secondary-200 bg-white/50 px-3 py-1 font-medium capitalize text-secondary-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-400">
            {current.foodType?.replace('_', ' ')}
          </span>
        </div>

        {current.description && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">Description</p>
            <p className="mt-1 text-sm text-secondary-600 dark:text-slate-300">{current.description}</p>
          </div>
        )}
        {current.notes && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">Notes for volunteer</p>
            <p className="mt-1 text-sm text-secondary-600 dark:text-slate-300">{current.notes}</p>
          </div>
        )}

        {current.images?.length > 0 && (
          <div>
            <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">
              <ImageIcon size={14} aria-hidden="true" /> Photos
            </p>
            <div className="flex flex-wrap gap-3">
              {current.images.map((img) => (
                <a key={img.publicId || img.url} href={resolveImageUrl(img.url)} target="_blank" rel="noreferrer" className="block h-28 w-28 overflow-hidden rounded-xl border border-secondary-200 dark:border-white/10">
                  <img src={resolveImageUrl(img.url)} alt={current.foodName} className="h-full w-full object-cover transition-transform hover:scale-105" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="glass-card space-y-4 p-6">
        <h2 className="inline-flex items-center gap-1.5 text-lg font-bold text-secondary-900 dark:text-white">
          <MapPin size={18} className="text-primary" aria-hidden="true" /> Pickup location
        </h2>
        <p className="text-sm text-secondary-500 dark:text-slate-400">{current.pickupLocation?.address || 'No address provided'}</p>
        {mapCenter && (
          <div className="overflow-hidden rounded-xl border border-secondary-200 dark:border-white/10">
            <MapContainer center={mapCenter} zoom={14} scrollWheelZoom={false} dragging={false} doubleClickZoom={false} className="h-56 w-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Marker position={mapCenter} />
            </MapContainer>
          </div>
        )}
      </div>

      <div className="glass-card space-y-4 p-6">
        <h2 className="text-lg font-bold text-secondary-900 dark:text-white">Status tracking</h2>
        <StatusTimeline status={current.status} statusHistory={current.statusHistory} />
        {current.status === 'cancelled' && current.cancelledReason && (
          <p className="text-xs text-secondary-400 dark:text-slate-500">Reason: {current.cancelledReason}</p>
        )}
      </div>

      {canCancel && (
        <div className="glass-card space-y-3 p-6">
          {!confirmingCancel ? (
            <button type="button" onClick={() => setConfirmingCancel(true)} className="btn-secondary !text-danger">
              <XCircle size={18} aria-hidden="true" /> Cancel this donation
            </button>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-secondary-600 dark:text-slate-300">Are you sure you want to cancel this donation? This cannot be undone.</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={actionStatus.cancel === 'loading'}
                  onClick={() => dispatch(cancelDonation({ id: current._id, reason: 'Cancelled by donor' }))}
                  className="btn-primary !bg-danger !shadow-none hover:!bg-danger/90"
                >
                  {actionStatus.cancel === 'loading' ? <Spinner size={16} /> : <XCircle size={16} aria-hidden="true" />}
                  Yes, cancel donation
                </button>
                <button type="button" onClick={() => setConfirmingCancel(false)} className="btn-secondary">
                  Keep donation
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <Link to="/donor/donate" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        Make another donation
      </Link>
    </div>
  );
};

export default DonationDetail;
