import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Flame, Soup, Building2, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import 'leaflet/dist/leaflet.css';
import { fetchNgoHeatmap } from '../../store/slices/ngoSlice';

const LAYERS = [
  { key: 'donationHotspots', icon: Soup, color: '#f97316', swatch: 'bg-[#f97316]' },
  { key: 'ngoCoverage', icon: Building2, color: '#0ea5e9', swatch: 'bg-[#0ea5e9]' },
  { key: 'demandGaps', icon: AlertTriangle, color: '#a855f7', swatch: 'bg-[#a855f7]' },
];

const radiusFor = (weight) => Math.min(28, Math.max(8, 6 + Math.sqrt(Math.max(weight, 1)) * 2.2));

const FitToPoints = ({ points }) => {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) {
      map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [40, 40] });
    } else if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 11);
    }
  }, [map, points]);
  return null;
};

/**
 * Renders each layer as real geo-points sized by their actual weight (meals,
 * capacity, or distance-to-nearest-NGO in km) — a circle-marker "heatmap" that
 * needs no extra plugin and never fabricates a hotspot that isn't backed by a
 * live donation or NGO record.
 */
const Heatmap = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { heatmap, heatmapStatus } = useSelector((state) => state.ngo);
  const { user } = useSelector((state) => state.auth);
  const [visibleLayers, setVisibleLayers] = useState(() => new Set(LAYERS.map((l) => l.key)));

  useEffect(() => {
    dispatch(fetchNgoHeatmap());
  }, [dispatch]);

  const toggleLayer = (key) => {
    setVisibleLayers((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const allPoints = useMemo(() => {
    if (!heatmap) return [];
    return LAYERS.flatMap((layer) => (heatmap[layer.key] || []).map((p) => ({ lat: p.lat, lng: p.lng })));
  }, [heatmap]);

  const fallbackCenter = useMemo(() => {
    const coords = user?.location?.coordinates;
    if (Array.isArray(coords) && coords.some((c) => c !== 0)) return { lat: coords[1], lng: coords[0] };
    return { lat: 20.5937, lng: 78.9629 };
  }, [user]);

  const isLoading = heatmapStatus === 'loading' && !heatmap;
  const center = allPoints[0] ? [allPoints[0].lat, allPoints[0].lng] : [fallbackCenter.lat, fallbackCenter.lng];

  return (
    <div className="space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <Flame size={14} aria-hidden="true" /> {t('ngoHeatmapPage.eyebrow')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('ngoHeatmapPage.heading')}</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          {t('ngoHeatmapPage.subheading')}
        </p>
      </div>

      <div className="glass-card flex flex-wrap gap-3 p-4">
        {LAYERS.map((layer) => {
          const Icon = layer.icon;
          const active = visibleLayers.has(layer.key);
          const count = heatmap?.[layer.key]?.length || 0;
          return (
            <button
              key={layer.key}
              type="button"
              onClick={() => toggleLayer(layer.key)}
              className={`flex min-w-[15rem] flex-1 items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                active
                  ? 'border-secondary-200 bg-white/60 dark:border-white/10 dark:bg-white/[0.03]'
                  : 'border-dashed border-secondary-200/70 opacity-50 dark:border-white/10'
              }`}
            >
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-white ${layer.swatch}`}>
                <Icon size={16} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-sm font-semibold text-secondary-900 dark:text-white">
                  {t(`ngoHeatmapPage.layers.${layer.key}.label`)}
                  <span className="rounded-full bg-secondary-100 px-2 py-0.5 text-xs font-bold text-secondary-500 dark:bg-white/10 dark:text-slate-300">{count}</span>
                </span>
                <span className="block truncate text-xs text-secondary-400 dark:text-slate-500">{t(`ngoHeatmapPage.layers.${layer.key}.desc`)}</span>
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
              <FitToPoints points={allPoints} />
              {LAYERS.map((layer) => {
                if (!visibleLayers.has(layer.key)) return null;
                return (heatmap?.[layer.key] || []).map((point, index) => (
                  <CircleMarker
                    key={`${layer.key}-${index}`}
                    center={[point.lat, point.lng]}
                    radius={radiusFor(point.weight)}
                    pathOptions={{ color: layer.color, fillColor: layer.color, fillOpacity: 0.35, weight: 2 }}
                  >
                    <Popup>
                      <p className="font-semibold">{t(`ngoHeatmapPage.layers.${layer.key}.label`)}</p>
                      {point.foodName && <p>{point.foodName}{point.category ? ` · ${t(`donation.categories.${point.category}`, point.category.replace(/_/g, ' '))}` : ''}</p>}
                      {point.name && <p>{point.name}</p>}
                      {layer.key === 'donationHotspots' && <p>{t('ngoHeatmapPage.mealsCount', { count: point.weight })}</p>}
                      {layer.key === 'ngoCoverage' && <p>{t('ngoHeatmapPage.capacityMealsDay', { count: point.weight })}</p>}
                      {layer.key === 'demandGaps' && <p>{t('ngoHeatmapPage.kmFromNearestNgo', { km: point.nearestNgoDistanceKm })}</p>}
                    </Popup>
                  </CircleMarker>
                ));
              })}
            </MapContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default Heatmap;
