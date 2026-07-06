import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import {
  ArrowLeft, MapPin, Clock, Soup, Utensils, Image as ImageIcon, Building2, Phone,
  Truck, Users, Sparkles, CheckCircle2, PackageCheck, Star,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import 'leaflet/dist/leaflet.css';
import StatusBadge from '../../components/dashboard/StatusBadge';
import StatusTimeline from '../../components/dashboard/StatusTimeline';
import VolunteerCard from '../../components/ngo/VolunteerCard';
import ContactDonorModal from '../../components/ngo/ContactDonorModal';
import Alert from '../../components/common/Alert';
import LazyImage from '../../components/common/LazyImage';
import {
  fetchRequestById, fetchNearbyVolunteers, assignVolunteer,
  clearCurrentRequest, clearNgoFeedback, submitVolunteerRating,
} from '../../store/slices/ngoSlice';

const formatDate = (date) =>
  date ? new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/api\/?$/, '');
const resolveImageUrl = (url) => (url?.startsWith('http') ? url : `${API_ORIGIN}${url}`);

const RequestDetail = () => {
  const { t } = useTranslation();
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const {
    currentRequest, currentRequestStatus,
    volunteers, volunteersStatus,
    actionStatus, actionMessage, actionError,
  } = useSelector((state) => state.ngo);
  const [contactOpen, setContactOpen] = useState(false);
  const [assigningId, setAssigningId] = useState(null);
  const [ratingScore, setRatingScore] = useState(0);
  const [ratingHover, setRatingHover] = useState(0);
  const [ratingFeedback, setRatingFeedback] = useState('');

  useEffect(() => {
    dispatch(fetchRequestById(id));
    return () => {
      dispatch(clearCurrentRequest());
      dispatch(clearNgoFeedback());
    };
  }, [dispatch, id]);

  const donation = currentRequest?.donation;
  const delivery = currentRequest?.delivery;
  const needsVolunteer = donation?.status === 'ngo_assigned';

  useEffect(() => {
    if (needsVolunteer && donation?._id) {
      dispatch(fetchNearbyVolunteers({ donationId: donation._id }));
    }
  }, [dispatch, needsVolunteer, donation?._id]);

  const coords = donation?.pickupLocation?.coordinates;
  const mapCenter = useMemo(() => (coords ? { lat: coords[1], lng: coords[0] } : null), [coords]);

  const handleAssign = async (volunteerId) => {
    setAssigningId(volunteerId);
    dispatch(clearNgoFeedback());
    await dispatch(assignVolunteer({ id: donation._id, volunteerId }));
    setAssigningId(null);
  };

  const handleRatingSubmit = (e) => {
    e.preventDefault();
    if (!ratingScore || !delivery?._id) return;
    dispatch(clearNgoFeedback());
    dispatch(submitVolunteerRating({
      deliveryId: delivery._id,
      score: ratingScore,
      feedback: ratingFeedback.trim() || undefined,
    }));
  };

  if (currentRequestStatus === 'loading' || !donation) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-48" />
        <div className="skeleton h-64 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <button
        type="button"
        onClick={() => navigate('/ngo/requests')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary-500 hover:text-primary dark:text-slate-400"
      >
        <ArrowLeft size={16} aria-hidden="true" /> {t('ngoRequestDetailPage.backToRequests')}
      </button>

      {actionError && <Alert variant="error">{actionError}</Alert>}
      {actionMessage && actionStatus.assignVolunteer === 'succeeded' && <Alert variant="success">{actionMessage}</Alert>}

      <div className="glass-card space-y-5 p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <h1 className="text-2xl font-extrabold text-secondary-900 dark:text-white">{donation.foodName}</h1>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-secondary-500 dark:text-slate-400">
              <Building2 size={14} aria-hidden="true" />
              {donation.donor?.donorProfile?.organizationName || donation.donor?.name}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={donation.status} />
            <button type="button" onClick={() => setContactOpen(true)} className="btn-secondary !px-3.5 !py-2 text-sm">
              <Phone size={15} aria-hidden="true" /> {t('cards.contactDonor')}
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.02]">
            <Soup size={18} className="text-primary" aria-hidden="true" />
            <div>
              <p className="text-xs text-secondary-400 dark:text-slate-500">{t('ngoRequestDetailPage.quantity')}</p>
              <p className="text-sm font-semibold text-secondary-900 dark:text-white">{donation.quantity?.value} {donation.quantity?.unit}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.02]">
            <Utensils size={18} className="text-accent-600 dark:text-accent-300" aria-hidden="true" />
            <div>
              <p className="text-xs text-secondary-400 dark:text-slate-500">{t('ngoRequestDetailPage.estimatedMeals')}</p>
              <p className="text-sm font-semibold text-secondary-900 dark:text-white">{donation.estimatedMeals ?? '—'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.02]">
            <Clock size={18} className="text-warning" aria-hidden="true" />
            <div>
              <p className="text-xs text-secondary-400 dark:text-slate-500">{t('ngoRequestDetailPage.pickupBy')}</p>
              <p className="text-sm font-semibold text-secondary-900 dark:text-white">{formatDate(donation.expiryTime)}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full border border-secondary-200 bg-white/50 px-3 py-1 font-medium capitalize text-secondary-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-400">
            {donation.category ? t(`donation.categories.${donation.category}`, donation.category.replace(/_/g, ' ')) : ''}
          </span>
          <span className="rounded-full border border-secondary-200 bg-white/50 px-3 py-1 font-medium capitalize text-secondary-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-400">
            {donation.foodType ? t(`donation.foodTypes.${donation.foodType}`, donation.foodType.replace(/_/g, ' ')) : ''}
          </span>
        </div>

        {donation.description && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('ngoRequestDetailPage.description')}</p>
            <p className="mt-1 text-sm text-secondary-600 dark:text-slate-300">{donation.description}</p>
          </div>
        )}

        {donation.images?.length > 0 && (
          <div>
            <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">
              <ImageIcon size={14} aria-hidden="true" /> {t('ngoRequestDetailPage.photos')}
            </p>
            <div className="flex flex-wrap gap-3">
              {donation.images.map((img) => (
                <a key={img.publicId || img.url} href={resolveImageUrl(img.url)} target="_blank" rel="noreferrer" className="block h-28 w-28 overflow-hidden rounded-xl border border-secondary-200 dark:border-white/10">
                  <LazyImage src={resolveImageUrl(img.url)} alt={donation.foodName} className="h-full w-full" imgClassName="transition-transform hover:scale-105" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="glass-card space-y-4 p-6">
        <h2 className="inline-flex items-center gap-1.5 text-lg font-bold text-secondary-900 dark:text-white">
          <MapPin size={18} className="text-primary" aria-hidden="true" /> {t('ngoRequestDetailPage.pickupLocation')}
        </h2>
        <p className="text-sm text-secondary-500 dark:text-slate-400">{donation.pickupLocation?.address || t('ngoRequestDetailPage.noAddress')}</p>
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

      {needsVolunteer && (
        <div className="glass-card space-y-4 p-6">
          <div>
            <h2 className="inline-flex items-center gap-1.5 text-lg font-bold text-secondary-900 dark:text-white">
              <Users size={18} className="text-primary" aria-hidden="true" /> {t('ngoRequestDetailPage.assignVolunteer')}
            </h2>
            <p className="text-sm text-secondary-500 dark:text-slate-400">
              {t('ngoRequestDetailPage.assignVolunteerSub')}
            </p>
          </div>

          {volunteersStatus === 'loading' && !volunteers.length ? (
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, i) => <div key={i} className="skeleton h-20 w-full" />)}
            </div>
          ) : volunteers.length === 0 ? (
            <div className="grid place-items-center gap-2 rounded-xl border border-dashed border-secondary-200 px-6 py-10 text-center dark:border-white/10">
              <Users size={28} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
              <p className="text-sm text-secondary-500 dark:text-slate-400">{t('ngoRequestDetailPage.noVolunteersNearby')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {volunteers.map((volunteer) => (
                <VolunteerCard
                  key={volunteer._id}
                  volunteer={volunteer}
                  onAssign={() => handleAssign(volunteer._id)}
                  assigning={assigningId === volunteer._id && actionStatus.assignVolunteer === 'loading'}
                  assignDisabled={actionStatus.assignVolunteer === 'loading'}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {donation.assignedVolunteer && (
        <div className="glass-card space-y-4 p-6">
          <h2 className="inline-flex items-center gap-1.5 text-lg font-bold text-secondary-900 dark:text-white">
            <Truck size={18} className="text-primary" aria-hidden="true" /> {t('ngoRequestDetailPage.volunteerDelivery')}
          </h2>
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.02]">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-base font-bold text-white">
              {donation.assignedVolunteer.name?.charAt(0)?.toUpperCase() || 'V'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{donation.assignedVolunteer.name}</p>
              <p className="truncate text-xs text-secondary-400 dark:text-slate-500">
                {donation.assignedVolunteer.phone}
                {donation.assignedVolunteer.volunteerProfile?.vehicleType && ` · ${donation.assignedVolunteer.volunteerProfile.vehicleType}`}
              </p>
            </div>
            {delivery && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
                <PackageCheck size={14} aria-hidden="true" />
                {t(`ngoRequestDetailPage.deliveryStatuses.${delivery.status}`, delivery.status)}
              </span>
            )}
          </div>
        </div>
      )}

      {delivery?.status === 'delivered' && donation.assignedVolunteer && (
        <div className="glass-card space-y-4 p-6">
          <h2 className="inline-flex items-center gap-1.5 text-lg font-bold text-secondary-900 dark:text-white">
            <Star size={18} className="text-warning" aria-hidden="true" /> {t('ngoRequestDetailPage.rateVolunteer')}
          </h2>

          {delivery.ngoRatingOfVolunteer?.score ? (
            <div className="rounded-xl border border-warning/30 bg-warning/5 px-4 py-4">
              <p className="mb-2 text-sm font-semibold text-secondary-700 dark:text-slate-200">{t('ngoRequestDetailPage.youRated')}</p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    size={22}
                    aria-hidden="true"
                    className={s <= delivery.ngoRatingOfVolunteer.score ? 'fill-warning text-warning' : 'text-secondary-200 dark:text-white/10'}
                  />
                ))}
                <span className="ml-2 text-sm font-bold text-warning">{t('ngoRequestDetailPage.scoreOf5', { score: delivery.ngoRatingOfVolunteer.score })}</span>
              </div>
              {delivery.ngoRatingOfVolunteer.feedback && (
                <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">"{delivery.ngoRatingOfVolunteer.feedback}"</p>
              )}
            </div>
          ) : (
            <form onSubmit={handleRatingSubmit} className="space-y-4">
              {actionStatus.rateVolunteer === 'failed' && actionError && <Alert variant="error">{actionError}</Alert>}
              {actionStatus.rateVolunteer === 'succeeded' && actionMessage && <Alert variant="success">{actionMessage}</Alert>}

              <div>
                <p className="mb-2 text-sm font-semibold text-secondary-700 dark:text-slate-200">
                  {t('ngoRequestDetailPage.howDid', { name: donation.assignedVolunteer.name })}
                </p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onMouseEnter={() => setRatingHover(s)}
                      onMouseLeave={() => setRatingHover(0)}
                      onClick={() => setRatingScore(s)}
                      className="transition-transform hover:scale-110 focus:outline-none"
                      aria-label={t('ngoRequestDetailPage.rateStars', { count: s })}
                    >
                      <Star
                        size={28}
                        className={
                          s <= (ratingHover || ratingScore)
                            ? 'fill-warning text-warning'
                            : 'text-secondary-200 dark:text-white/10'
                        }
                      />
                    </button>
                  ))}
                  {ratingScore > 0 && (
                    <span className="ml-2 text-sm font-semibold text-warning">{t('ngoRequestDetailPage.scoreOf5', { score: ratingScore })}</span>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="ratingFeedback" className="mb-1.5 block text-sm font-semibold text-secondary-700 dark:text-slate-200">
                  {t('ngoRequestDetailPage.feedbackOptional')} <span className="font-normal text-secondary-400 dark:text-slate-500">({t('common.optional')})</span>
                </label>
                <textarea
                  id="ratingFeedback"
                  rows={3}
                  maxLength={500}
                  className="input-field resize-none"
                  placeholder={t('ngoRequestDetailPage.sharePlaceholder')}
                  value={ratingFeedback}
                  onChange={(e) => setRatingFeedback(e.target.value)}
                />
                <p className="mt-1 text-right text-xs text-secondary-400 dark:text-slate-500">{ratingFeedback.length}/500</p>
              </div>

              <button
                type="submit"
                disabled={!ratingScore || actionStatus.rateVolunteer === 'loading'}
                className="btn-primary !px-6 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionStatus.rateVolunteer === 'loading' ? t('ngoRequestDetailPage.submitting') : t('ngoRequestDetailPage.submitRating')}
              </button>
            </form>
          )}
        </div>
      )}

      <div className="glass-card space-y-4 p-6">
        <h2 className="inline-flex items-center gap-1.5 text-lg font-bold text-secondary-900 dark:text-white">
          <Sparkles size={18} className="text-primary" aria-hidden="true" /> {t('ngoRequestDetailPage.auditTrail')}
        </h2>
        <p className="text-sm text-secondary-500 dark:text-slate-400">
          {t('ngoRequestDetailPage.auditTrailSub')}
        </p>
        <StatusTimeline status={donation.status} statusHistory={currentRequest.auditTrail} />
        {donation.status === 'cancelled' && donation.cancelledReason && (
          <p className="text-xs text-secondary-400 dark:text-slate-500">{t('ngoRequestDetailPage.reasonColon', { reason: donation.cancelledReason })}</p>
        )}
        {donation.status === 'delivered' && (
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-success">
            <CheckCircle2 size={16} aria-hidden="true" /> {t('ngoRequestDetailPage.deliveredSuccess')}
          </p>
        )}
      </div>

      <ContactDonorModal open={contactOpen} onClose={() => setContactOpen(false)} donor={donation.donor} foodName={donation.foodName} />
    </div>
  );
};

export default RequestDetail;
