import { useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Crosshair, MapPin, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { getCurrentPosition, reverseGeocode } from '../../utils/geolocation';

// Bundlers don't resolve Leaflet's default marker image URLs — point them at the imported assets
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const FALLBACK_CENTER = { lat: 20.5937, lng: 78.9629 }; // India, roughly centred

const ClickToPlace = ({ onPlace }) => {
  useMapEvents({
    click(e) {
      onPlace(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

/**
 * Combo pickup-location input: GPS auto-detect + draggable/clickable Leaflet map +
 * editable address text. `value` = { lat, lng, address, city, state, pincode, country } | null.
 * Calls `onChange` with the same shape (addresses are forced to English via Nominatim accept-language=en).
 */
const LocationPicker = ({ value, onChange, error }) => {
  const { t } = useTranslation();
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  const center = value?.lat != null ? { lat: value.lat, lng: value.lng } : FALLBACK_CENTER;

  const applyPosition = async (lat, lng) => {
    onChange({ ...(value || {}), lat, lng, address: value?.address || '' });
    const geo = await reverseGeocode(lat, lng);
    onChange({ lat, lng, ...geo });
  };

  const handleUseCurrentLocation = async () => {
    setGeoError('');
    setLocating(true);
    try {
      const position = await getCurrentPosition();
      const { latitude, longitude } = position.coords;
      await applyPosition(latitude, longitude);
    } catch (err) {
      setGeoError(`${err.message} ${t('location.pickOnMap')}`);
    } finally {
      setLocating(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={handleUseCurrentLocation} disabled={locating} className="btn-secondary !px-4 !py-2.5 text-sm">
          {locating ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Crosshair size={16} aria-hidden="true" />}
          {locating ? t('location.detecting') : t('location.useCurrentLocation')}
        </button>
        {value?.lat != null && (
          <span className="inline-flex items-center gap-1.5 text-xs text-secondary-500 dark:text-slate-400">
            <MapPin size={14} aria-hidden="true" />
            {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
          </span>
        )}
      </div>

      {geoError && <p className="text-xs font-medium text-danger">{geoError}</p>}

      <div className="overflow-hidden rounded-xl border border-secondary-200 dark:border-white/10">
        <MapContainer center={center} zoom={value?.lat != null ? 14 : 5} scrollWheelZoom className="h-72 w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickToPlace onPlace={applyPosition} />
          {value?.lat != null && (
            <Marker
              position={center}
              draggable
              eventHandlers={{
                dragend: (e) => {
                  const { lat, lng } = e.target.getLatLng();
                  applyPosition(lat, lng);
                },
              }}
            />
          )}
        </MapContainer>
      </div>
      <p className="text-xs text-secondary-400 dark:text-slate-500">{t('location.fineTuneHint')}</p>

      <input
        type="text"
        className="input-field"
        placeholder={t('location.pickupAddressPlaceholder')}
        value={value?.address || ''}
        onChange={(e) => onChange({ ...(value || center), address: e.target.value })}
      />
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
};

export default LocationPicker;
