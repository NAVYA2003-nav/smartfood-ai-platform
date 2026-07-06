/* eslint-disable no-console */
// CommonJS mirror of frontend/src/utils/geolocation.js's reverseGeocode, used
// only by the location verification smoke test (Node has no ESM-CJS
// interop without extra config). Keep behavior identical: force English via
// Accept-Language header + accept-language query param, return structured
// { address, city, state, pincode, country } with a non-blank address.

const NOMINATIM_REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse';

const formatCoordinates = (lat, lng) => `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`;

const hasNonLatinScript = (str) => /[^ -ɏ]/.test(str || '');

async function reverseGeocode(lat, lng) {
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

module.exports = { reverseGeocode, formatCoordinates, hasNonLatinScript };
