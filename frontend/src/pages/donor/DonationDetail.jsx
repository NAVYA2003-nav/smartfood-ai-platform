import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import { ArrowLeft, MapPin, Clock, Soup, Utensils, Image as ImageIcon, XCircle, Activity, QrCode, Star, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import 'leaflet/dist/leaflet.css';
import StatusBadge from '../../components/dashboard/StatusBadge';
import StatusTimeline from '../../components/dashboard/StatusTimeline';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import LazyImage from '../../components/common/LazyImage';
import QrCodeDisplay from '../../components/common/QrCodeDisplay';
import RatingModal from '../../components/common/RatingModal';
import RatingStars from '../../components/common/RatingStars';
import { fetchDonation, cancelDonation, clearCurrentDonation, clearDonationFeedback } from '../../store/slices/donationSlice';
import api from '../../services/api';

const formatDate = (date) =>
  date ? new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/api\/?$/, '');

const resolveImageUrl = (url) => (url?.startsWith('http') ? url : `${API_ORIGIN}${url}`);

const DonationDetail = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { current, currentStatus, actionStatus, actionError, actionMessage } = useSelector((state) => state.donations);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [qrData, setQrData] = useState(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [ratingModal, setRatingModal] = useState(null); // { type, targetName }
  const [ratedTypes, setRatedTypes] = useState(new Set());

  const loadQr = async () => {
    if (qrData) { setShowQr(true); return; }
    setQrLoading(true);
    try {
      const { data } = await api.get(`/qr/donation/${id}`);
      setQrData(data.data ?? data);
      setShowQr(true);
    } catch {
      // silently ignore; QR not generated yet
    } finally {
      setQrLoading(false);
    }
  };

  const handleRatingSubmitted = (type) => setRatedTypes((s) => new Set([...s, type]));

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
        <ArrowLeft size={16} aria-hidden="true" /> {t('donation.backToMyDonations')}
      </button>

      {actionError && <Alert variant="error">{actionError}</Alert>}
      {actionMessage && actionStatus.cancel === 'succeeded' && <Alert variant="success">{actionMessage}</Alert>}

      <div className="glass-card space-y-5 p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <h1 className="text-2xl font-extrabold text-secondary-900 dark:text-white">{current.foodName}</h1>
            <p className="mt-1 text-sm text-secondary-400 dark:text-slate-500">{t('donation.submittedOn', { date: formatDate(current.createdAt) })}</p>
          </div>
          <StatusBadge status={current.status} />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.02]">
            <Soup size={18} className="text-primary" aria-hidden="true" />
            <div>
              <p className="text-xs text-secondary-400 dark:text-slate-500">{t('donation.quantity')}</p>
              <p className="text-sm font-semibold text-secondary-900 dark:text-white">{current.quantity?.value} {current.quantity?.unit}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.02]">
            <Utensils size={18} className="text-accent-600 dark:text-accent-300" aria-hidden="true" />
            <div>
              <p className="text-xs text-secondary-400 dark:text-slate-500">{t('donation.estimatedMeals')}</p>
              <p className="text-sm font-semibold text-secondary-900 dark:text-white">{current.estimatedMeals ?? '—'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.02]">
            <Clock size={18} className="text-warning" aria-hidden="true" />
            <div>
              <p className="text-xs text-secondary-400 dark:text-slate-500">{t('donation.pickupBy')}</p>
              <p className="text-sm font-semibold text-secondary-900 dark:text-white">{formatDate(current.expiryTime)}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full border border-secondary-200 bg-white/50 px-3 py-1 font-medium capitalize text-secondary-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-400">
            {t(`donation.categories.${current.category}`, current.category?.replace('_', ' '))}
          </span>
          <span className="rounded-full border border-secondary-200 bg-white/50 px-3 py-1 font-medium capitalize text-secondary-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-400">
            {t(`donation.foodTypes.${current.foodType}`, current.foodType?.replace('_', ' '))}
          </span>
        </div>

        {current.description && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('donation.description')}</p>
            <p className="mt-1 text-sm text-secondary-600 dark:text-slate-300">{current.description}</p>
          </div>
        )}
        {current.notes && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">{t('donation.notes')}</p>
            <p className="mt-1 text-sm text-secondary-600 dark:text-slate-300">{current.notes}</p>
          </div>
        )}

        {current.images?.length > 0 && (
          <div>
            <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-secondary-400 dark:text-slate-500">
              <ImageIcon size={14} aria-hidden="true" /> {t('donation.photos')}
            </p>
            <div className="flex flex-wrap gap-3">
              {current.images.map((img) => (
                <a key={img.publicId || img.url} href={resolveImageUrl(img.url)} target="_blank" rel="noreferrer" className="block h-28 w-28 overflow-hidden rounded-xl border border-secondary-200 dark:border-white/10">
                  <LazyImage src={resolveImageUrl(img.url)} alt={current.foodName} className="h-full w-full" imgClassName="transition-transform hover:scale-105" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="glass-card space-y-4 p-6">
        <h2 className="inline-flex items-center gap-1.5 text-lg font-bold text-secondary-900 dark:text-white">
          <MapPin size={18} className="text-primary" aria-hidden="true" /> {t('donation.pickupLocation')}
        </h2>
        <p className="text-sm text-secondary-500 dark:text-slate-400">{current.pickupLocation?.address || t('donation.noAddressProvided')}</p>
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
        <h2 className="inline-flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
          <Activity size={18} className="text-primary" aria-hidden="true" /> {t('donation.statusTracking')}
        </h2>
        <StatusTimeline status={current.status} statusHistory={current.statusHistory} />
        {current.status === 'cancelled' && current.cancelledReason && (
          <p className="text-xs text-secondary-400 dark:text-slate-500">{t('donation.cancelledReasonLabel', { reason: current.cancelledReason })}</p>
        )}
      </div>

      {/* QR Code section */}
      <div className="glass-card space-y-4 p-6">
        <div className="flex items-center justify-between">
          <h2 className="inline-flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
            <QrCode size={18} className="text-primary" aria-hidden="true" /> {t('donation.qrCodeTitle')}
          </h2>
          <button
            type="button"
            onClick={() => showQr ? setShowQr(false) : loadQr()}
            className="btn-secondary !px-3 !py-1.5 text-xs gap-1.5"
            disabled={qrLoading}
          >
            {qrLoading ? <Spinner size={12} /> : <ChevronDown size={14} className={showQr ? 'rotate-180' : ''} />}
            {showQr ? t('common.close') : t('donation.downloadQr')}
          </button>
        </div>
        <AnimatePresence>
          {showQr && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <QrCodeDisplay
                donationId={id}
                qrDataUrl={qrData?.qrDataUrl ?? qrData?.qrCode?.dataUrl}
                qrToken={qrData?.qrToken ?? qrData?.qrCode?.token}
                compact={false}
              />
              {qrData?.scanHistory?.length > 0 && (
                <div className="mt-5">
                  <p className="mb-2 text-xs font-bold uppercase tracking-widest text-secondary-400 dark:text-slate-500">{t('donation.scanHistory')}</p>
                  <ul className="space-y-2">
                    {qrData.scanHistory.map((scan, i) => (
                      <li key={i} className="flex items-center gap-3 rounded-xl bg-secondary-50/50 px-4 py-3 text-xs dark:bg-white/[0.02]">
                        <span className={`rounded-full px-2 py-0.5 font-bold uppercase ${scan.scanType === 'pickup' ? 'bg-primary/15 text-primary' : 'bg-success/15 text-success'}`}>
                          {t(`donation.scanType.${scan.scanType}`, scan.scanType)}
                        </span>
                        <span className="text-secondary-600 dark:text-slate-300">
                          {scan.scannedBy?.name || t('donation.unknownScanner')} · {new Date(scan.timestamp).toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Rating section (shown when delivered) */}
      {current.status === 'delivered' && (
        <div className="glass-card space-y-4 p-6">
          <h2 className="inline-flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
            <Star size={18} className="text-yellow-500" aria-hidden="true" /> {t('donation.rateYourExperience')}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {/* Rate Volunteer */}
            <div className="rounded-xl border border-secondary-100 bg-secondary-50/50 p-4 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-sm font-semibold text-secondary-900 dark:text-white mb-1">{t('donation.volunteerLabel')}</p>
              {ratedTypes.has('donor_rates_volunteer') ? (
                <p className="text-xs text-success flex items-center gap-1"><Star size={11} fill="currentColor" /> {t('donation.ratedThankYou')}</p>
              ) : (
                <button
                  type="button"
                  onClick={() => setRatingModal({ type: 'donor_rates_volunteer', targetName: t('donation.theVolunteer') })}
                  className="btn-secondary mt-2 !px-3 !py-1.5 text-xs gap-1.5"
                >
                  <Star size={12} aria-hidden="true" /> {t('donation.rateVolunteer')}
                </button>
              )}
            </div>
            {/* Rate NGO */}
            <div className="rounded-xl border border-secondary-100 bg-secondary-50/50 p-4 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-sm font-semibold text-secondary-900 dark:text-white mb-1">{t('donation.ngoLabel')}</p>
              {ratedTypes.has('donor_rates_ngo') ? (
                <p className="text-xs text-success flex items-center gap-1"><Star size={11} fill="currentColor" /> {t('donation.ratedThankYou')}</p>
              ) : (
                <button
                  type="button"
                  onClick={() => setRatingModal({ type: 'donor_rates_ngo', targetName: t('donation.theNgo') })}
                  className="btn-secondary mt-2 !px-3 !py-1.5 text-xs gap-1.5"
                >
                  <Star size={12} aria-hidden="true" /> {t('donation.rateNgo')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {ratingModal && (
        <RatingModal
          isOpen={!!ratingModal}
          onClose={() => setRatingModal(null)}
          deliveryId={current.delivery?._id ?? current.delivery}
          ratingType={ratingModal.type}
          targetName={ratingModal.targetName}
          onSubmit={() => handleRatingSubmitted(ratingModal.type)}
        />
      )}

      {canCancel && (
        <div className="glass-card space-y-3 p-6">
          {!confirmingCancel ? (
            <div>
              <p className="mb-3 text-sm text-secondary-500 dark:text-slate-400">{t('donation.stillPendingHint')}</p>
              <button type="button" onClick={() => setConfirmingCancel(true)} className="btn-secondary !text-danger border-danger/30 hover:!border-danger/60">
                <XCircle size={18} aria-hidden="true" /> {t('donation.cancelDonation')}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-secondary-600 dark:text-slate-300">{t('donation.confirmCancelHint')}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={actionStatus.cancel === 'loading'}
                  onClick={() => dispatch(cancelDonation({ id: current._id, reason: 'Cancelled by donor' }))}
                  className="btn-danger"
                >
                  {actionStatus.cancel === 'loading' ? <Spinner size={16} /> : <XCircle size={16} aria-hidden="true" />}
                  {t('donation.cancelDonation')}
                </button>
                <button type="button" onClick={() => setConfirmingCancel(false)} className="btn-secondary">
                  {t('donation.cancel')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <Link to="/donor/donate" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        {t('donation.makeAnotherDonation')}
      </Link>
    </div>
  );
};

export default DonationDetail;
