import { useEffect, useMemo, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import { fetchVolunteerDashboard } from '../store/slices/volunteerSlice';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

const PING_INTERVAL_MS = 10_000; // "every 10 seconds" per the Module 5 spec
const DASHBOARD_REFRESH_MS = 30_000;

// Mirrors the server's own gate (`status: { $in: ['assigned', 'picked_up', 'on_the_way'] }`
// in server.js' volunteer:location_update handler) — but only once the
// volunteer has *accepted* the job, since broadcasting a position before
// that would be premature.
const TRACKABLE_STAGES = ['accepted', 'picked_up', 'in_transit'];

/**
 * Drives the real-time GPS pipeline from the volunteer's side: while they have
 * an accepted-but-not-yet-completed delivery, reads the browser's actual
 * geolocation every ~10s and emits `volunteer:location_update` (deliveryId,
 * volunteerId, latitude, longitude) over Socket.io. The server persists it on
 * the Delivery doc (GeoJSON `liveLocation`, 2dsphere-indexed, + `lastLocationUpdate`)
 * and rebroadcasts it so the NGO dashboard, donor tracking view and the
 * volunteer's own Live Navigation map all stay in sync.
 *
 * Mounted once from VolunteerDashboardLayout so tracking continues no matter
 * which volunteer page is open.
 */
const useVolunteerLocation = () => {
  const dispatch = useDispatch();
  const userId = useSelector((state) => state.auth.user?._id);
  const role = useSelector((state) => state.auth.user?.role);
  const dashboard = useSelector((state) => state.volunteer.dashboard);

  const isVolunteer = role === 'volunteer';

  // Keep `dashboard.activeDeliveries` fresh so we notice newly-accepted jobs
  // and completed ones (which should stop tracking) even if the volunteer
  // never opens the Dashboard page itself.
  useEffect(() => {
    if (!isVolunteer || !userId) return undefined;

    dispatch(fetchVolunteerDashboard());
    const refresh = setInterval(() => dispatch(fetchVolunteerDashboard()), DASHBOARD_REFRESH_MS);
    return () => clearInterval(refresh);
  }, [isVolunteer, userId, dispatch]);

  const activeDeliveryId = useMemo(() => {
    const active = (dashboard?.activeDeliveries || []).find((d) => TRACKABLE_STAGES.includes(d.stage));
    return active?._id || null;
  }, [dashboard]);

  const socketRef = useRef(null);

  useEffect(() => {
    if (!isVolunteer || !userId || !activeDeliveryId) return undefined;
    if (!('geolocation' in navigator)) return undefined;

    const socket = io(SOCKET_URL, { withCredentials: true });
    socketRef.current = socket;

    const sendPing = () => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          socket.emit('volunteer:location_update', {
            deliveryId: activeDeliveryId,
            volunteerId: userId,
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        () => {
          /* Permission denied or unavailable — silently skip this ping, retry on the next tick */
        },
        { enableHighAccuracy: true, maximumAge: 8000, timeout: 9000 }
      );
    };

    sendPing();
    const timer = setInterval(sendPing, PING_INTERVAL_MS);

    return () => {
      clearInterval(timer);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isVolunteer, userId, activeDeliveryId]);
};

export default useVolunteerLocation;
