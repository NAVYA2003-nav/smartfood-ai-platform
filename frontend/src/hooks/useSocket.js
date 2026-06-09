import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import { fetchNotifications } from '../store/slices/notificationSlice';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

// Real-time events the server targets at a user's room (see server.js `join`
// handler + io.to(userId).emit(...) calls in donationController/ngoController).
// Each one means "something changed that affects your notifications" — so we
// simply refresh the notification list/badge rather than keeping a parallel
// duplicate of server-side state on the client.
const NOTIFICATION_TRIGGER_EVENTS = [
  'donation:new',
  'donation:accepted',
  'donation:status',
  'delivery:assigned',
  'delivery:status',
  'delivery:accepted',
  'delivery:picked_up',
  'delivery:in_transit',
  'delivery:completed',
  'delivery:rated',
];

/**
 * Connects to the Socket.io server once a user is authenticated, joins their
 * personal room (so the server can target them with io.to(userId).emit(...)),
 * and refreshes notifications whenever a real-time trigger event arrives.
 * Disconnects automatically on logout / unmount.
 */
const useSocket = () => {
  const dispatch = useDispatch();
  const userId = useSelector((state) => state.auth.user?._id);

  useEffect(() => {
    if (!userId) return undefined;

    const socket = io(SOCKET_URL, { withCredentials: true });

    socket.on('connect', () => {
      socket.emit('join', userId);
    });

    const refreshNotifications = () => {
      dispatch(fetchNotifications({ page: 1, limit: 1 }));
    };

    NOTIFICATION_TRIGGER_EVENTS.forEach((event) => socket.on(event, refreshNotifications));

    return () => {
      NOTIFICATION_TRIGGER_EVENTS.forEach((event) => socket.off(event, refreshNotifications));
      socket.disconnect();
    };
  }, [userId, dispatch]);
};

export default useSocket;
