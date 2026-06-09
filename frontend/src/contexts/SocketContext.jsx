import { useEffect, useRef, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { io } from 'socket.io-client';
import { fetchNotifications } from '../store/slices/notificationSlice';
import { SocketContext } from './socketCtx';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

const NOTIFICATION_EVENTS = [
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

export function SocketProvider({ children }) {
  const dispatch = useDispatch();
  const userId = useSelector((s) => s.auth.user?._id);
  const [socket, setSocket] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!userId) return;

    const sock = io(SOCKET_URL, { withCredentials: true });

    sock.on('connect', () => sock.emit('join', userId));

    const refreshNotifications = () => dispatch(fetchNotifications({ page: 1, limit: 1 }));
    NOTIFICATION_EVENTS.forEach((e) => sock.on(e, refreshNotifications));

    // Deferred setState to avoid cascading render lint error
    timerRef.current = setTimeout(() => setSocket(sock), 0);

    return () => {
      clearTimeout(timerRef.current);
      NOTIFICATION_EVENTS.forEach((e) => sock.off(e, refreshNotifications));
      sock.disconnect();
      timerRef.current = setTimeout(() => setSocket(null), 0);
    };
  }, [userId, dispatch]);

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}
