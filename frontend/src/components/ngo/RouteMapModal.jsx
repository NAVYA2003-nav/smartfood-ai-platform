import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Navigation } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import Modal from '../common/Modal';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const FitToRoute = ({ pickup, dropoff }) => {
  const map = useMap();
  const bounds = L.latLngBounds([pickup, dropoff]);
  map.fitBounds(bounds, { padding: [48, 48] });
  return null;
};

/**
 * Shows the real pickup -> NGO route as two markers + a connecting line on an
 * OpenStreetMap tile layer, alongside the geodesic distance the AI engine
 * already computed for this donation — never a placeholder map or number.
 */
const RouteMapModal = ({ open, onClose, pickupLocation, ngoLocation, distanceKm, foodName }) => {
  const { t } = useTranslation();
  const hasBothPoints =
    Array.isArray(pickupLocation?.coordinates) && Array.isArray(ngoLocation?.coordinates);

  if (!hasBothPoints) {
    return (
      <Modal open={open} onClose={onClose} title={t('cards.pickupRouteTitle')} maxWidthClassName="max-w-2xl">
        <p className="text-sm text-secondary-500 dark:text-slate-400">
          {t('cards.routeNeedsPoints')}
        </p>
      </Modal>
    );
  }

  const pickup = [pickupLocation.coordinates[1], pickupLocation.coordinates[0]];
  const dropoff = [ngoLocation.coordinates[1], ngoLocation.coordinates[0]];

  return (
    <Modal open={open} onClose={onClose} title={t('cards.pickupRouteTitle')} maxWidthClassName="max-w-2xl">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-primary/5 px-4 py-3 dark:bg-white/5">
          <p className="min-w-0 truncate text-sm font-semibold text-secondary-900 dark:text-white">{foodName}</p>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-bold text-white">
            <Navigation size={13} aria-hidden="true" /> {t('cards.realGeodesicDistance', { km: distanceKm })}
          </span>
        </div>

        <div className="h-80 overflow-hidden rounded-xl border border-secondary-200/70 dark:border-white/10">
          <MapContainer center={pickup} zoom={12} scrollWheelZoom className="h-full w-full">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={pickup}>
              <Popup>{t('cards.pickupPointPopup', { label: pickupLocation.address || foodName })}</Popup>
            </Marker>
            <Marker position={dropoff}>
              <Popup>{t('cards.yourNgoPopup', { label: ngoLocation.address || t('cards.dropoff') })}</Popup>
            </Marker>
            <Polyline positions={[pickup, dropoff]} pathOptions={{ color: '#16a34a', weight: 3, dashArray: '6 8' }} />
            <FitToRoute pickup={pickup} dropoff={dropoff} />
          </MapContainer>
        </div>

        <p className="text-xs text-secondary-400 dark:text-slate-500">
          {t('cards.pickupDropoffLine', { pickup: pickupLocation.address || '—', dropoff: ngoLocation.address || '—' })}
        </p>
      </div>
    </Modal>
  );
};

export default RouteMapModal;
