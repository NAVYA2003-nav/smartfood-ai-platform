// Shared geolocation + reverse-geocoding helpers.
// Centralises GPS detection (standard error messages) and Nominatim
// reverse-geocoding (forced English results, structured address fields)
// so every page (registration, profile, donate food, location tracker, ...)
// behaves consistently.

export const GEO_ERROR_CODES = {
  UNSUPPORTED: 'unsupported',
  PERMISSION_DENIED: 'permission-denied',
  UNAVAILABLE: 'unavailable',
  TIMEOUT: 'timeout',
};

export const GEO_ERROR_MESSAGES = {
  [GEO_ERROR_CODES.UNSUPPORTED]: 'Geolocation is not supported by this browser.',
  [GEO_ERROR_CODES.PERMISSION_DENIED]: 'Location permission denied. Please allow location access in your browser settings and try again.',
  [GEO_ERROR_CODES.UNAVAILABLE]: 'Your location is currently unavailable. Please check that GPS/location services are turned on.',
  [GEO_ERROR_CODES.TIMEOUT]: 'Location request timed out. Please try again.',
};

/**
 * Promise-based wrapper around navigator.geolocation.getCurrentPosition with
 * standardized error codes/messages (permission denied / GPS unavailable / timeout).
 */
export function getCurrentPosition(options = {}) {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject({ code: GEO_ERROR_CODES.UNSUPPORTED, message: GEO_ERROR_MESSAGES[GEO_ERROR_CODES.UNSUPPORTED] });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => resolve(position),
      (err) => {
        let code = GEO_ERROR_CODES.UNAVAILABLE;
        if (err.code === err.PERMISSION_DENIED) code = GEO_ERROR_CODES.PERMISSION_DENIED;
        else if (err.code === err.TIMEOUT) code = GEO_ERROR_CODES.TIMEOUT;
        reject({ code, message: GEO_ERROR_MESSAGES[code] });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000, ...options }
    );
  });
}

const NOMINATIM_REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse';

// Detects leftover non-Latin script (e.g. Kannada) in case a server ever
// ignores the English-language request — lets us fall back to structured fields.
//  -ɏ covers space, ASCII punctuation/digits, Latin-1 Supplement and
// Latin Extended A/B — anything outside that range is treated as non-Latin.
const hasNonLatinScript = (str) => /[^ -ɏ]/.test(str || '');

export const formatCoordinates = (lat, lng) => `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`;

/**
 * Reverse-geocodes coordinates via Nominatim, forcing English results
 * (Accept-Language header + accept-language query param) and returning a
 * structured, never-blank address: { address, city, state, pincode, country }.
 */
export async function reverseGeocode(lat, lng) {
  const fallback = { address: formatCoordinates(lat, lng), city: '', state: '', pincode: '', country: '' };

  try {
    const url = `${NOMINATIM_REVERSE_URL}?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=en`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'en',
        'User-Agent': 'SmartFoodAI/1.0',
      },
    });
    if (!res.ok) return fallback;

    const data = await res.json();
    const addr = data?.address || {};

    const city = addr.city || addr.town || addr.village || addr.municipality || addr.county || addr.suburb || '';
    const state = addr.state || '';
    const pincode = addr.postcode || '';
    const country = addr.country || 'India';

    let address = data?.display_name || '';
    if (!address || hasNonLatinScript(address)) {
      // Build a clean English address from structured fields when display_name
      // is missing or still contains a local-language script.
      address = [addr.road || addr.neighbourhood || addr.suburb, city, state, pincode, country]
        .filter(Boolean)
        .filter((value, index, arr) => arr.indexOf(value) === index)
        .join(', ');
    }

    return { address: address || fallback.address, city, state, pincode, country };
  } catch {
    return fallback;
  }
}
