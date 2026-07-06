import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Radio, Soup, Building2, HandHeart, ShieldCheck, Truck, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import 'leaflet/dist/leaflet.css';
import useSocket from '../../hooks/useSocket';
import StatCard from '../../components/dashboard/StatCard';
import LiveActivityFeed from '../../components/common/LiveActivityFeed';
import { fetchPresence, fetchLiveMap, fetchAuditLogs, setPresence, applyLiveDeliveryLocation } from '../../store/slices/adminSlice';
import { riskColor } from '../../utils/risk';

const REFRESH_MS = 10000;
const FALLBACK_CENTER = [20.5937, 78.9629];

const PRESENCE_CARDS = [
  { key: 'donor', labelKey: 'admin.commandCenterPage.donorsOnline', totalKey: 'donor', icon: Soup, tone: 'primary' },
  { key: 'ngo', labelKey: 'admin.commandCenterPage.ngosOnline', totalKey: 'ngo', icon: Building2, tone: 'accent' },
  { key: 'volunteer', labelKey: 'admin.commandCenterPage.volunteersOnline', totalKey: 'volunteer', icon: HandHeart, tone: 'success' },
  { key: 'admin', labelKey: 'admin.commandCenterPage.adminsOnline', totalKey: null, icon: ShieldCheck, tone: 'warning' },
];

const FEED_EVENTS = ['donation:new', 'donation:accepted', 'delivery:assigned', 'delivery:status'];

const useFormatFeedEvent = () => {
  const { t } = useTranslation();
  return (eventName, payload) => {
    switch (eventName) {
      case 'donation:new':
        return { title: t('admin.commandCenterPage.events.newDonationTitle'), detail: payload?.foodName || t('admin.commandCenterPage.events.newDonationDetail') };
      case 'donation:accepted':
        return { title: t('admin.commandCenterPage.events.donationAcceptedTitle'), detail: payload?.foodName || t('admin.commandCenterPage.events.donationAcceptedDetail') };
      case 'delivery:assigned':
        return { title: t('admin.commandCenterPage.events.deliveryAssignedTitle'), detail: payload?.deliveryId ? t('admin.commandCenterPage.events.deliveryIdDetail', { id: String(payload.deliveryId).slice(-6).toUpperCase() }) : t('admin.commandCenterPage.events.deliveryAssignedDetail') };
      case 'delivery:status':
        return {
          title: t('admin.commandCenterPage.events.deliveryStatusTitle', { status: t(`donation.status.${payload?.status || 'updated'}`, (payload?.status || 'updated').replace(/_/g, ' ')) }),
          detail: payload?.deliveryId ? t('admin.commandCenterPage.events.deliveryIdDetail', { id: String(payload.deliveryId).slice(-6).toUpperCase() }) : '',
        };
      default:
        return { title: eventName, detail: '' };
    }
  };
};

const toLatLng = (point) =>
  Array.isArray(point?.coordinates) && point.coordinates.length === 2 && point.coordinates.some((c) => c !== 0)
    ? [point.coordinates[1], point.coordinates[0]]
    : null;

const FitToPoints = ({ points }) => {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [32, 32] });
    else if (points.length === 1) map.setView(points[0], 12);
  }, [map, points]);
  return null;
};

/**
 * Real-time operations dashboard for admins: presence counters update live
 * via the `presence:update` socket broadcast (seeded by GET /admin/presence),
 * the donation/delivery feed reuses LiveActivityFeed, and the map + volunteer
 * list poll GET /admin/live-map every 10s while volunteer positions refine
 * live via `volunteer:location_update`.
 */
const useAuditActionToEvent = () => {
  const { t } = useTranslation();
  return (action) => {
    switch (action) {
      case 'donation_created': return { title: t('admin.commandCenterPage.events.newDonationTitle'), detail: t('admin.commandCenterPage.events.donationSubmittedDetail') };
      case 'ngo_approved': return { title: t('admin.commandCenterPage.events.ngoApprovedTitle'), detail: t('admin.commandCenterPage.events.ngoApprovedDetail') };
      case 'delivery_completed': return { title: t('admin.commandCenterPage.events.deliveryCompletedTitle'), detail: t('admin.commandCenterPage.events.deliveryCompletedDetail') };
      case 'volunteer_assigned': return { title: t('admin.commandCenterPage.events.volunteerAssignedTitle'), detail: t('admin.commandCenterPage.events.volunteerAssignedDetail') };
      default: return { title: action ? t(`admin.auditLogsPage.actions.${action}`, action.replace(/_/g, ' ')) : t('activity.events.default'), detail: '' };
    }
  };
};

const CommandCenter = () => {
  const { t } = useTranslation();
  const formatFeedEvent = useFormatFeedEvent();
  const auditActionToEvent = useAuditActionToEvent();
  const dispatch = useDispatch();
  const socket = useSocket();
  const { user } = useSelector((state) => state.auth);
  const { presence, liveMap, liveMapStatus, auditLogs } = useSelector((state) => state.admin);
  const [lastSync, setLastSync] = useState(null);
  const [initialFeedItems, setInitialFeedItems] = useState([]);

  useEffect(() => {
    dispatch(fetchPresence());
    dispatch(fetchAuditLogs({ limit: 15 })).then((res) => {
      const items = (res?.payload?.data?.items || []).map((log) => {
        const { title, detail } = auditActionToEvent(log.action);
        return {
          id: log._id || `audit-${Date.now()}-${Math.random()}`,
          eventName: log.action || 'activity',
          title,
          detail: log.message || detail,
          timestamp: new Date(log.createdAt || Date.now()),
        };
      });
      setInitialFeedItems(items);
    });
    const load = () => dispatch(fetchLiveMap()).then(() => setLastSync(new Date()));
    load();
    const interval = setInterval(load, REFRESH_MS);
    return () => clearInterval(interval);
  }, [dispatch]);

  useEffect(() => {
    if (!socket) return undefined;
    const handlePresence = (counts) => dispatch(setPresence(counts));
    const handleLocation = (payload) => {
      if (!payload?.deliveryId) return;
      dispatch(applyLiveDeliveryLocation(payload));
    };
    socket.on('presence:update', handlePresence);
    socket.on('volunteer:location_update', handleLocation);
    return () => {
      socket.off('presence:update', handlePresence);
      socket.off('volunteer:location_update', handleLocation);
    };
  }, [socket, dispatch]);

  const fallbackCenter = useMemo(() => {
    const coords = user?.location?.coordinates;
    return Array.isArray(coords) && coords.some((c) => c !== 0) ? [coords[1], coords[0]] : FALLBACK_CENTER;
  }, [user]);

  const mapPoints = useMemo(() => {
    if (!liveMap) return [];
    const collected = [];
    (liveMap.activeDeliveries || []).forEach((d) => {
      const pos = toLatLng(d.liveLocation) || toLatLng(d.pickupLocation);
      if (pos) collected.push(pos);
    });
    (liveMap.volunteers || []).filter((v) => v.isOnline).forEach((v) => {
      const pos = toLatLng(v.location);
      if (pos) collected.push(pos);
    });
    return collected;
  }, [liveMap]);

  const activeByVolunteer = useMemo(() => {
    const map = new Map();
    (liveMap?.activeDeliveries || []).forEach((d) => {
      const volId = d.volunteer?._id || d.volunteer?.id;
      if (volId) map.set(String(volId), d);
    });
    return map;
  }, [liveMap]);

  const trackedVolunteers = useMemo(
    () =>
      (liveMap?.volunteers || [])
        .slice()
        .sort((a, b) => Number(b.isOnline) - Number(a.isOnline))
        .slice(0, 8),
    [liveMap]
  );

  const center = mapPoints[0] || fallbackCenter;
  const isMapLoading = liveMapStatus === 'loading' && !liveMap;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <Radio size={14} aria-hidden="true" /> {t('admin.commandCenterPage.eyebrow')}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('admin.commandCenterPage.heading')}</h1>
          <p className="mt-2 max-w-2xl text-sm text-secondary-500 dark:text-slate-400">
            {t('admin.commandCenterPage.subheading')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
            <Radio size={13} aria-hidden="true" /> {t('admin.commandCenterPage.live')}
          </span>
          {lastSync && (
            <span className="inline-flex items-center gap-1.5 text-xs text-secondary-400 dark:text-slate-500">
              <Clock size={13} aria-hidden="true" /> {t('admin.commandCenterPage.synced', { time: lastSync.toLocaleTimeString() })}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PRESENCE_CARDS.map(({ key, labelKey, totalKey, icon, tone }) => {
          const online = presence?.[key] || 0;
          const total = totalKey ? (presence?.totals?.[totalKey] || 0) : null;
          const hint = total !== null
            ? t('admin.commandCenterPage.ofConnected', { online, total })
            : t('admin.commandCenterPage.onlinePlatformWide', { count: presence?.total || 0 });
          return (
            <StatCard key={key} label={t(labelKey)} value={online} icon={icon} tone={tone} hint={hint} />
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <LiveActivityFeed socket={socket} events={FEED_EVENTS} formatEvent={formatFeedEvent} title={t('admin.commandCenterPage.liveFeedTitle')} maxVisible={8} initialItems={initialFeedItems} />

        <div className="glass-card p-5">
          <h2 className="mb-4 inline-flex items-center gap-2 text-base font-bold text-secondary-900 dark:text-white">
            <HandHeart size={16} className="text-primary" aria-hidden="true" /> {t('admin.commandCenterPage.liveVolunteerTracking')}
          </h2>
          {trackedVolunteers.length === 0 ? (
            <p className="py-6 text-center text-sm text-secondary-400 dark:text-slate-500">{t('admin.commandCenterPage.noVolunteersLocated')}</p>
          ) : (
            <ul className="space-y-2">
              {trackedVolunteers.map((v) => {
                const activeDelivery = activeByVolunteer.get(String(v.id));
                return (
                  <li
                    key={v.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-secondary-200/60 bg-white/40 px-3.5 py-2.5 dark:border-white/5 dark:bg-white/[0.02]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{v.name}</p>
                      <p className="truncate text-xs text-secondary-400 dark:text-slate-500">
                        {v.vehicleType || t('admin.liveMapPage.vehicleNA')} · {v.isAvailable ? t('admin.liveMapPage.available') : t('admin.liveMapPage.unavailable')}
                      </p>
                      {activeDelivery && (
                        <p className="truncate text-xs text-primary">
                          {t('admin.commandCenterPage.onDelivery', { food: activeDelivery.donation?.foodName || t('admin.aiCenterPage.colFood'), ngo: activeDelivery.ngo?.name || t('admin.liveMapPage.ngoLabel') })}
                        </p>
                      )}
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                        v.isOnline ? 'bg-success/10 text-success' : 'bg-secondary-100 text-secondary-400 dark:bg-white/5 dark:text-slate-500'
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${v.isOnline ? 'bg-success' : 'bg-secondary-300 dark:bg-slate-600'}`} />
                      {v.isOnline ? t('admin.commandCenterPage.online') : t('admin.commandCenterPage.offline')}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="glass-card overflow-hidden p-2">
        <div className="flex items-center justify-between px-3 py-2">
          <h2 className="inline-flex items-center gap-2 text-base font-bold text-secondary-900 dark:text-white">
            <Truck size={16} className="text-primary" aria-hidden="true" /> {t('admin.commandCenterPage.liveDeliveryMap')}
          </h2>
          <span className="text-xs text-secondary-400 dark:text-slate-500">{t('admin.commandCenterPage.activeDeliveriesCount', { count: liveMap?.activeDeliveries?.length || 0 })}</span>
        </div>
        {isMapLoading ? (
          <div className="skeleton h-80 w-full rounded-xl" />
        ) : (
          <div className="h-80 overflow-hidden rounded-xl border border-secondary-200/70 dark:border-white/10">
            <MapContainer center={center} zoom={6} scrollWheelZoom className="h-full w-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FitToPoints points={mapPoints} />

              {(liveMap?.volunteers || []).map((v) => {
                  const pos = toLatLng(v.location);
                  if (!pos) return null;
                  const fillColor = v.isOnline ? (v.isAvailable ? '#16a34a' : '#94a3b8') : '#cbd5e1';
                  const strokeColor = v.isOnline ? '#16a34a' : '#94a3b8';
                  return (
                    <CircleMarker
                      key={`vol-${v.id}`}
                      center={pos}
                      radius={v.isOnline ? 9 : 6}
                      pathOptions={{ color: strokeColor, weight: 2, fillColor, fillOpacity: v.isOnline ? 1 : 0.5 }}
                    >
                      <Popup>
                        <p className="font-semibold">{v.name}</p>
                        <p className="text-xs">{v.vehicleType || t('admin.liveMapPage.vehicleNA')} · {v.isAvailable ? t('admin.liveMapPage.available') : t('admin.liveMapPage.unavailable')}</p>
                        <p className="text-xs">{v.isOnline ? `🟢 ${t('admin.commandCenterPage.online')}` : `⚫ ${t('admin.commandCenterPage.offline')}`}</p>
                      </Popup>
                    </CircleMarker>
                  );
                })}

              {(liveMap?.activeDeliveries || []).map((d) => {
                const pos = toLatLng(d.liveLocation) || toLatLng(d.pickupLocation);
                if (!pos) return null;
                return (
                  <CircleMarker key={`del-${d.id}`} center={pos} radius={11} pathOptions={{ color: '#fff', weight: 3, fillColor: '#a855f7', fillOpacity: 0.95 }}>
                    <Popup>
                      <p className="font-semibold">{d.donation?.foodName || t('admin.liveMapPage.delivery')}</p>
                      <p className="text-xs">{t('admin.liveMapPage.route', { donor: d.donor?.name, ngo: d.ngo?.name })}</p>
                      <p className="text-xs">{t('admin.liveMapPage.volunteerColon', { name: d.volunteer?.name || t('admin.liveMapPage.unassigned') })}</p>
                      <p className="text-xs">{t('admin.liveMapPage.statusColon', { status: d.status ? t(`donation.status.${d.status}`, d.status.replace(/_/g, ' ')) : '' })}</p>
                    </Popup>
                  </CircleMarker>
                );
              })}

              {(liveMap?.hungerHotspots || []).map((h, i) => {
                const pos = toLatLng(h.location);
                if (!pos) return null;
                return (
                  <CircleMarker
                    key={`hunger-${h.ngoId || i}`}
                    center={pos}
                    radius={10 + (h.riskScore || 0) / 10}
                    pathOptions={{ color: '#fff', weight: 2, fillColor: riskColor(h.riskScore), fillOpacity: 0.5 }}
                  >
                    <Popup>
                      <p className="font-semibold">{h.regionLabel || t('admin.liveMapPage.region')}</p>
                      <p className="text-xs">{t('admin.liveMapPage.riskScoreLabel')} <span className="font-semibold" style={{ color: riskColor(h.riskScore) }}>{h.riskScore}%</span></p>
                      <p className="text-xs">{t('admin.liveMapPage.predictedMeals', { count: h.predictedMealsNeeded ?? '—' })}</p>
                    </Popup>
                  </CircleMarker>
                );
              })}
            </MapContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default CommandCenter;
