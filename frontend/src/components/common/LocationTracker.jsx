import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import api from '../../services/api';

// Nominatim rate-limit: 1 req/s — we call at most once per 30 s so this is fine
const NOMINATIM = 'https://nominatim.openstreetmap.org/reverse';
const INTERVAL_MS = 30_000;

async function reverseGeocode(lat, lng) {
  try {
    const r = await fetch(`${NOMINATIM}?lat=${lat}&lon=${lng}&format=json`, {
      headers: { 'Accept-Language': 'en', 'User-Agent': 'SmartFoodAI/1.0' },
    });
    if (!r.ok) return {};
    const geo = await r.json();
    return {
      address: geo.display_name || '',
      city: geo.address?.city || geo.address?.town || geo.address?.village || '',
      state: geo.address?.state || '',
      country: geo.address?.country || '',
    };
  } catch {
    return {};
  }
}

export default function LocationTracker() {
  // Only track the userId — avoids re-triggering on profile updates
  const userId = useSelector((s) => s.auth.user?._id);
  const activeRef = useRef(true);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!userId || !navigator.geolocation) return;

    activeRef.current = true;

    const push = () => {
      navigator.geolocation.getCurrentPosition(
        async ({ coords }) => {
          if (!activeRef.current) return;
          const { latitude, longitude } = coords;
          const geo = await reverseGeocode(latitude, longitude);
          api.patch('/auth/location', { latitude, longitude, ...geo }).catch(() => {});
        },
        () => {}, // GPS denied — silent
        { enableHighAccuracy: false, timeout: 10_000, maximumAge: 25_000 }
      );
    };

    push();
    intervalRef.current = setInterval(push, INTERVAL_MS);

    return () => {
      activeRef.current = false;
      clearInterval(intervalRef.current);
    };
  }, [userId]); // re-run only when user identity changes (login / logout / role switch)

  return null; // no UI — purely side-effecting
}
