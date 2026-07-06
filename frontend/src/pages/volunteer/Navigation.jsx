import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import { MapContainer, TileLayer, Marker, CircleMarker, Polyline, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Navigation as NavigationIcon, MapPin, Clock, Building2, Soup, Radio, Compass } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import StageBadge from '../../components/volunteer/StageBadge';
import { fetchDeliveryById, setLiveDeliveryLocation, clearCurrentDelivery } from '../../store/slices/volunteerSlice';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
const FALLBACK_CENTER = [20.5937, 78.9629];

const toLatLng = (point) => (Array.isArray(point?.coordinates) && point.coordinates.length === 2 ? [point.coordinates[1], point.coordinates[0]] : null);

const FitToPoints = ({ points }) => {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [56, 56] });
    else if (points.length === 1) map.setView(points[0], 14);
  }, [map, points]);
  return null;
};

const formatTime = (date) => (date ? new Date(date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—');

const NAVIGABLE_STAGES = ['accepted', 'picked_up', 'in_transit'];

/**
 * Live-navigation map for a single delivery: real Volunteer / Donor / NGO
 * positions on OpenStreetMap tiles via Leaflet, the planned pickup -> drop-off
 * route, and ETA / Distance Remaining recomputed by the backend from the
 * volunteer's most recent GPS ping (`navigation.distanceRemainingKm/etaRemainingMinutes`
 * in GET /api/volunteer/deliveries/:id). The volunteer marker updates live as
 * `volunteer:location_update` events arrive over Socket.io — no polling needed.
 */
const Navigation = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const { dashboard, currentDelivery, currentDeliveryStatus } = useSelector((state) => state.volunteer);
  const [lastPing, setLastPing] = useState(null);

  const navigableDeliveries = useMemo(() => {
    const all = [...(dashboard?.activeDeliveries || []), ...(dashboard?.upcomingDeliveries || [])];
    return all.filter((d) => NAVIGABLE_STAGES.includes(d.stage) || d.stage === 'assigned');
  }, [dashboard]);

  const selectedId = searchParams.get('delivery') || navigableDeliveries[0]?._id || null;

  useEffect(() => {
    if (!selectedId) {
      dispatch(clearCurrentDelivery());
      return undefined;
    }
    dispatch(fetchDeliveryById(selectedId));
    return () => dispatch(clearCurrentDelivery());
  }, [dispatch, selectedId]);

  // Live GPS over Socket.io — the same `volunteer:location_update` broadcast
  // that updates the Admin/NGO dashboards keeps this map's volunteer marker
  // (and the recomputed ETA/Distance Remaining on refetch) in sync in real time.
  useEffect(() => {
    if (!selectedId) return undefined;
    const socket = io(SOCKET_URL, { withCredentials: true });

    const handleLocation = (payload) => {
      if (payload?.deliveryId !== selectedId) return;
      dispatch(setLiveDeliveryLocation(payload));
      setLastPing(payload.timestamp);
      // Refresh so the server-computed Distance/ETA Remaining stay accurate too
      dispatch(fetchDeliveryById(selectedId));
    };

    socket.on('volunteer:location_update', handleLocation);
    return () => {
      socket.off('volunteer:location_update', handleLocation);
      socket.disconnect();
    };
  }, [dispatch, selectedId]);

  const handleSelect = (id) => setSearchParams(id ? { delivery: id } : {});

  const nav = currentDelivery?.navigation;
  const volunteerPos = toLatLng(nav?.volunteer);
  const donorPos = toLatLng(nav?.donor);
  const ngoPos = toLatLng(nav?.ngo);
  const pickupPos = toLatLng(nav?.pickup);
  const dropoffPos = toLatLng(nav?.dropoff);

  const points = [volunteerPos, donorPos, ngoPos, pickupPos, dropoffPos].filter(Boolean);
  const center = points[0] || FALLBACK_CENTER;
  const isLoading = currentDeliveryStatus === 'loading' && !currentDelivery;
  const isTracking = volunteerPos && currentDelivery && NAVIGABLE_STAGES.includes(currentDelivery.stage);

  return (
    <div className="space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <NavigationIcon size={14} aria-hidden="true" /> {t('volunteerNavigationPage.eyebrow')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('volunteerNavigationPage.heading')}</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          {t('volunteerNavigationPage.subheading')}
        </p>
      </div>

      {navigableDeliveries.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {navigableDeliveries.map((d) => (
            <button
              key={d._id}
              type="button"
              onClick={() => handleSelect(d._id)}
              className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                d._id === selectedId
                  ? 'border-primary bg-primary text-white shadow-glow'
                  : 'border-secondary-200 text-secondary-600 hover:border-primary/40 hover:text-primary dark:border-white/10 dark:text-slate-300'
              }`}
            >
              <Soup size={14} aria-hidden="true" />
              <span className="max-w-[12rem] truncate">{d.foodItem?.foodName || t('cards.delivery')}</span>
              <span className={`h-1.5 w-1.5 rounded-full ${d._id === selectedId ? 'bg-white' : 'bg-current opacity-50'}`} aria-hidden="true" />
              <span className="text-xs opacity-80">{d.stageLabel}</span>
            </button>
          ))}
        </div>
      )}

      {!selectedId ? (
        <div className="glass-card grid place-items-center gap-3 px-6 py-16 text-center">
          <Compass size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
          <p className="text-sm text-secondary-500 dark:text-slate-400">
            {t('volunteerNavigationPage.acceptToUnlock')}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="glass-card overflow-hidden p-2 lg:col-span-2">
            {isLoading ? (
              <div className="skeleton h-[28rem] w-full rounded-xl" />
            ) : (
              <div className="h-[28rem] overflow-hidden rounded-xl border border-secondary-200/70 dark:border-white/10">
                <MapContainer center={center} zoom={12} scrollWheelZoom className="h-full w-full">
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <FitToPoints points={points} />

                  {pickupPos && dropoffPos && (
                    <Polyline positions={[pickupPos, dropoffPos]} pathOptions={{ color: '#16a34a', weight: 3, dashArray: '6 8' }} />
                  )}
                  {volunteerPos && (
                    <Polyline
                      positions={[volunteerPos, nav?.nextWaypoint === 'pickup' ? (donorPos || pickupPos) : (ngoPos || dropoffPos)]}
                      pathOptions={{ color: '#0ea5e9', weight: 3 }}
                    />
                  )}

                  {donorPos && (
                    <Marker position={donorPos}>
                      <Popup>
                        <p className="font-semibold">{t('volunteerNavigationPage.donorPickup')}</p>
                        <p>{currentDelivery?.donor?.name}</p>
                        <p className="text-xs">{currentDelivery?.pickupAddress}</p>
                      </Popup>
                    </Marker>
                  )}
                  {ngoPos && (
                    <Marker position={ngoPos}>
                      <Popup>
                        <p className="font-semibold">{t('volunteerNavigationPage.ngoDropoff')}</p>
                        <p>{currentDelivery?.ngo?.name}</p>
                        <p className="text-xs">{currentDelivery?.dropAddress}</p>
                      </Popup>
                    </Marker>
                  )}
                  {volunteerPos && (
                    <CircleMarker center={volunteerPos} radius={10} pathOptions={{ color: '#fff', weight: 3, fillColor: '#16a34a', fillOpacity: 1 }}>
                      <Popup>
                        <p className="font-semibold">{t('volunteerNavigationPage.youLive')}</p>
                        <p className="text-xs">{t('volunteerNavigationPage.lastUpdate', { time: formatTime(currentDelivery?.lastLocationUpdate || lastPing) })}</p>
                      </Popup>
                    </CircleMarker>
                  )}
                </MapContainer>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="glass-card space-y-4 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wide text-secondary-500 dark:text-slate-400">{t('volunteerNavigationPage.tripStatus')}</h2>
                {currentDelivery && <StageBadge stage={currentDelivery.stage} label={currentDelivery.stageLabel} />}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-secondary-200/70 bg-white/40 px-4 py-3 dark:border-white/10 dark:bg-white/[0.02]">
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary-400 dark:text-slate-500">
                    <NavigationIcon size={12} aria-hidden="true" /> {t('volunteerNavigationPage.distanceRemaining')}
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-secondary-900 dark:text-white">
                    {nav?.distanceRemainingKm != null ? t('volunteerNavigationPage.kmFormat', { km: nav.distanceRemainingKm }) : '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-secondary-200/70 bg-white/40 px-4 py-3 dark:border-white/10 dark:bg-white/[0.02]">
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary-400 dark:text-slate-500">
                    <Clock size={12} aria-hidden="true" /> {t('volunteerNavigationPage.eta')}
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-secondary-900 dark:text-white">
                    {nav?.etaRemainingMinutes != null ? t('volunteerNavigationPage.minFormat', { minutes: nav.etaRemainingMinutes }) : '—'}
                  </p>
                </div>
              </div>
              <p className="text-xs text-secondary-400 dark:text-slate-500">
                {t('volunteerNavigationPage.headingTo')} <span className="font-semibold text-secondary-600 dark:text-slate-300">{nav?.nextWaypoint === 'pickup' ? t('volunteerNavigationPage.donorPickupPoint') : t('volunteerNavigationPage.ngoDropoffPoint')}</span>
              </p>
            </div>

            <div className="glass-card space-y-3 p-5">
              <h2 className="text-sm font-bold uppercase tracking-wide text-secondary-500 dark:text-slate-400">{t('volunteerNavigationPage.waypoints')}</h2>
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><MapPin size={14} aria-hidden="true" /></span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-secondary-900 dark:text-white">{currentDelivery?.donor?.name || t('volunteerNavigationPage.donor')}</p>
                  <p className="truncate text-xs text-secondary-500 dark:text-slate-400">{currentDelivery?.pickupAddress || '—'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent-600 dark:text-accent-300"><Building2 size={14} aria-hidden="true" /></span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-secondary-900 dark:text-white">{currentDelivery?.ngo?.name || t('volunteerNavigationPage.ngo')}</p>
                  <p className="truncate text-xs text-secondary-500 dark:text-slate-400">{currentDelivery?.dropAddress || '—'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg ${isTracking ? 'bg-success/10 text-success' : 'bg-secondary-200/60 text-secondary-400 dark:bg-white/5 dark:text-slate-500'}`}>
                  <Radio size={14} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-secondary-900 dark:text-white">{t('volunteerNavigationPage.yourLivePosition')}</p>
                  <p className="truncate text-xs text-secondary-500 dark:text-slate-400">
                    {isTracking
                      ? t('volunteerNavigationPage.broadcasting', { time: formatTime(currentDelivery?.lastLocationUpdate || lastPing) })
                      : t('volunteerNavigationPage.trackingStarts')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Navigation;
