import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import api from '../../services/api';
import { reverseGeocode } from '../../utils/geolocation';

// Nominatim rate-limit: 1 req/s — we call at most once per 30 s so this is fine
const INTERVAL_MS = 30_000;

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
