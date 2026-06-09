import { useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Crosshair, MapPin, Loader2 } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Bundlers don't resolve Leaflet's default marker image URLs — point them at the imported assets
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const FALLBACK_CENTER = { lat: 20.5937, lng: 78.9629 }; // India, roughly centred

const reverseGeocode = async (lat, lng) => {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return '';
    const data = await res.json();
    return data?.display_name || '';
  } catch {
    return '';
  }
};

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
 * editable address text. `value` = { lat, lng, address } | null. Calls `onChange` with the same shape.
 */
const LocationPicker = ({ value, onChange, error }) => {
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  const center = value?.lat != null ? { lat: value.lat, lng: value.lng } : FALLBACK_CENTER;

  const applyPosition = async (lat, lng) => {
    onChange({ lat, lng, address: value?.address || '' });
    const address = await reverseGeocode(lat, lng);
    if (address) onChange({ lat, lng, address });
  };

  const handleUseCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      setGeoError('Geolocation is not supported by this browser.');
      return;
    }
    setGeoError('');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        await applyPosition(latitude, longitude);
        setLocating(false);
      },
      (err) => {
        setGeoError(err.code === err.PERMISSION_DENIED ? 'Location permission denied — pick a spot on the map instead.' : 'Could not detect your location — pick a spot on the map instead.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={handleUseCurrentLocation} disabled={locating} className="btn-secondary !px-4 !py-2.5 text-sm">
          {locating ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Crosshair size={16} aria-hidden="true" />}
          {locating ? 'Detecting…' : 'Use my current location'}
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
      <p className="text-xs text-secondary-400 dark:text-slate-500">Click anywhere on the map or drag the pin to fine-tune the pickup spot.</p>

      <input
        type="text"
        className="input-field"
        placeholder="Pickup address"
        value={value?.address || ''}
        onChange={(e) => onChange({ ...(value || center), address: e.target.value })}
      />
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
};

export default LocationPicker;
