import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, Soup, Building2, HandHeart, Truck, Radio, Clock } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import { fetchLiveMap } from '../../store/slices/adminSlice';

const REFRESH_MS = 10000;
const FALLBACK_CENTER = [20.5937, 78.9629];

const LAYERS = [
  { key: 'donors', label: 'Donors', icon: Soup, color: '#f97316', swatch: 'bg-[#f97316]' },
  { key: 'ngos', label: 'NGOs', icon: Building2, color: '#0ea5e9', swatch: 'bg-[#0ea5e9]' },
  { key: 'volunteers', label: 'Volunteers', icon: HandHeart, color: '#16a34a', swatch: 'bg-[#16a34a]' },
  { key: 'activeDeliveries', label: 'Active deliveries', icon: Truck, color: '#a855f7', swatch: 'bg-[#a855f7]' },
];

const formatLastSeen = (lastSeen) => {
  if (!lastSeen) return 'Never';
  const diff = Math.floor((Date.now() - new Date(lastSeen).getTime()) / 60000);
  if (diff < 1) return 'Just now';
  if (diff < 60) return `${diff} min ago`;
  return `${Math.floor(diff / 60)} hr ago`;
};

const toLatLng = (point) =>
  Array.isArray(point?.coordinates) && point.coordinates.length === 2 && point.coordinates.some((c) => c !== 0)
    ? [point.coordinates[1], point.coordinates[0]]
    : null;

const FitToPoints = ({ points }) => {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [48, 48] });
    else if (points.length === 1) map.setView(points[0], 12);
  }, [map, points]);
  return null;
};

const formatTime = (date) => (date ? new Date(date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—');

/**
 * Real-time operations map: every marker is a real, geo-located donor / NGO /
 * volunteer / active-delivery position pulled from GET /admin/live-map, polled
 * every 10s per spec. Active-delivery positions also refine live the moment a
 * `volunteer:location_update` Socket.io event lands (handled in adminSlice via
 * applyLiveDeliveryLocation, dispatched from the Deliveries monitor's socket —
 * this page just re-polls on its own cadence so it never drifts for long).
 */
const LiveMap = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { liveMap, liveMapStatus } = useSelector((state) => state.admin);
  const [visibleLayers, setVisibleLayers] = useState(() => new Set(LAYERS.map((l) => l.key)));
  const [lastSync, setLastSync] = useState(null);

  useEffect(() => {
    const load = () => dispatch(fetchLiveMap()).then(() => setLastSync(new Date()));
    load();
    const interval = setInterval(load, REFRESH_MS);
    return () => clearInterval(interval);
  }, [dispatch]);

  const toggleLayer = (key) => {
    setVisibleLayers((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const fallbackCenter = useMemo(() => {
    const coords = user?.location?.coordinates;
    return Array.isArray(coords) && coords.some((c) => c !== 0) ? [coords[1], coords[0]] : FALLBACK_CENTER;
  }, [user]);

  const points = useMemo(() => {
    if (!liveMap) return [];
    const collected = [];
    LAYERS.forEach((layer) => {
      if (!visibleLayers.has(layer.key)) return;
      (liveMap[layer.key] || []).forEach((item) => {
        const pos = layer.key === 'activeDeliveries' ? toLatLng(item.liveLocation) || toLatLng(item.pickupLocation) : toLatLng(item.location);
        if (pos) collected.push(pos);
      });
    });
    return collected;
  }, [liveMap, visibleLayers]);

  const center = points[0] || fallbackCenter;
  const isLoading = liveMapStatus === 'loading' && !liveMap;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <MapPin size={14} aria-hidden="true" /> Live Map Center
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Where everything is, right now</h1>
          <p className="mt-2 max-w-2xl text-sm text-secondary-500 dark:text-slate-400">
            Real OpenStreetMap tiles via Leaflet — every marker is a live, geo-located donor, NGO, volunteer or active delivery. Refreshes every 10 seconds.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
            <Radio size={13} aria-hidden="true" /> Live
          </span>
          {lastSync && (
            <span className="inline-flex items-center gap-1.5 text-xs text-secondary-400 dark:text-slate-500">
              <Clock size={13} aria-hidden="true" /> Synced {lastSync.toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>

      <div className="glass-card flex flex-wrap gap-3 p-4">
        {LAYERS.map((layer) => {
          const Icon = layer.icon;
          const active = visibleLayers.has(layer.key);
          const count = liveMap?.[layer.key]?.length || 0;
          return (
            <button
              key={layer.key}
              type="button"
              onClick={() => toggleLayer(layer.key)}
              className={`flex min-w-[12rem] flex-1 items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                active
                  ? 'border-secondary-200 bg-white/60 dark:border-white/10 dark:bg-white/[0.03]'
                  : 'border-dashed border-secondary-200/70 opacity-50 dark:border-white/10'
              }`}
            >
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-white ${layer.swatch}`}>
                <Icon size={16} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-secondary-900 dark:text-white">{layer.label}</span>
                <span className="block text-xs text-secondary-400 dark:text-slate-500">
            {count} located
            {layer.key !== 'activeDeliveries' && (() => {
              const online = (liveMap?.[layer.key] || []).filter((u) => u.isOnline).length;
              return online > 0 ? <span className="ml-1 text-success">· {online} online</span> : null;
            })()}
          </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="glass-card overflow-hidden p-2">
        {isLoading ? (
          <div className="skeleton h-[32rem] w-full rounded-xl" />
        ) : (
          <div className="h-[32rem] overflow-hidden rounded-xl border border-secondary-200/70 dark:border-white/10">
            <MapContainer center={center} zoom={6} scrollWheelZoom className="h-full w-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FitToPoints points={points} />

              {visibleLayers.has('donors') && (liveMap?.donors || []).map((d) => {
                const pos = toLatLng(d.location);
                if (!pos) return null;
                return (
                  <CircleMarker key={`donor-${d.id}`} center={pos} radius={d.isOnline ? 11 : 8} pathOptions={{ color: d.isOnline ? '#16a34a' : '#fff', weight: 2, fillColor: '#f97316', fillOpacity: d.isOnline ? 1 : 0.6 }}>
                    <Popup>
                      <p className="font-semibold">{d.name}</p>
                      {d.organizationName && <p className="text-xs">{d.organizationName}</p>}
                      <p className="text-xs text-secondary-500">Donor</p>
                      <p className={`text-xs font-semibold mt-1 ${d.isOnline ? 'text-green-600' : 'text-secondary-400'}`}>
                        {d.isOnline ? '🟢 Online now' : `⚫ ${formatLastSeen(d.lastSeen)}`}
                      </p>
                    </Popup>
                  </CircleMarker>
                );
              })}

              {visibleLayers.has('ngos') && (liveMap?.ngos || []).map((n) => {
                const pos = toLatLng(n.location);
                if (!pos) return null;
                return (
                  <CircleMarker key={`ngo-${n.id}`} center={pos} radius={n.isOnline ? 12 : 9} pathOptions={{ color: n.isOnline ? '#16a34a' : '#fff', weight: 2, fillColor: '#0ea5e9', fillOpacity: n.isOnline ? 1 : 0.6 }}>
                    <Popup>
                      <p className="font-semibold">{n.organizationName || n.name}</p>
                      <p className="text-xs">Daily capacity: {n.capacity || 0} meals</p>
                      <p className="text-xs text-secondary-500">NGO</p>
                      <p className={`text-xs font-semibold mt-1 ${n.isOnline ? 'text-green-600' : 'text-secondary-400'}`}>
                        {n.isOnline ? '🟢 Online now' : `⚫ ${formatLastSeen(n.lastSeen)}`}
                      </p>
                    </Popup>
                  </CircleMarker>
                );
              })}

              {visibleLayers.has('volunteers') && (liveMap?.volunteers || []).map((v) => {
                const pos = toLatLng(v.location);
                if (!pos) return null;
                return (
                  <CircleMarker key={`vol-${v.id}`} center={pos} radius={v.isOnline ? 10 : 7} pathOptions={{ color: v.isOnline ? '#16a34a' : '#fff', weight: 2, fillColor: v.isAvailable ? '#16a34a' : '#94a3b8', fillOpacity: v.isOnline ? 1 : 0.6 }}>
                    <Popup>
                      <p className="font-semibold">{v.name}</p>
                      <p className="text-xs">{v.vehicleType || 'Vehicle n/a'} · {v.isAvailable ? 'Available' : 'Unavailable'}</p>
                      <p className="text-xs text-secondary-500">Volunteer</p>
                      <p className={`text-xs font-semibold mt-1 ${v.isOnline ? 'text-green-600' : 'text-secondary-400'}`}>
                        {v.isOnline ? '🟢 Online now' : `⚫ ${formatLastSeen(v.lastSeen)}`}
                      </p>
                    </Popup>
                  </CircleMarker>
                );
              })}

              {visibleLayers.has('activeDeliveries') && (liveMap?.activeDeliveries || []).map((d) => {
                const pos = toLatLng(d.liveLocation) || toLatLng(d.pickupLocation);
                if (!pos) return null;
                return (
                  <CircleMarker key={`del-${d.id}`} center={pos} radius={11} pathOptions={{ color: '#fff', weight: 3, fillColor: '#a855f7', fillOpacity: 0.95 }}>
                    <Popup>
                      <p className="font-semibold">{d.donation?.foodName || 'Delivery'}</p>
                      <p className="text-xs">{d.donor?.name} → {d.ngo?.name}</p>
                      <p className="text-xs">Volunteer: {d.volunteer?.name || 'Unassigned'}</p>
                      <p className="text-xs">Status: {d.status?.replace(/_/g, ' ')}</p>
                      {d.lastLocationUpdate && <p className="text-xs text-secondary-500">Updated {formatTime(d.lastLocationUpdate)}</p>}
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

export default LiveMap;
