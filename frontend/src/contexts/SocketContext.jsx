import { useEffect, useRef, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { io } from 'socket.io-client';
import { fetchNotifications, addNotification, setRewardEarned } from '../store/slices/notificationSlice';
import { SocketContext, setActiveSocket } from './socketCtx';
import { requestPushPermission, showLocalNotification } from '../services/pushNotifications';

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
  'account:status_changed',
  // Phase 2 events
  'qr:scanned',
  'certificate:ready',
];

// Events that bump the notification counter via API refetch
const REFETCH_EVENTS = new Set([
  'donation:new', 'donation:accepted', 'donation:status',
  'delivery:assigned', 'delivery:status', 'delivery:accepted',
  'delivery:picked_up', 'delivery:in_transit', 'delivery:completed',
  'delivery:rated', 'certificate:ready', 'account:status_changed',
]);

export function SocketProvider({ children }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const userId = useSelector((s) => s.auth.user?._id);
  const role = useSelector((s) => s.auth.user?.role);
  const [socket, setSocket] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    // Connect unconditionally — public pages (landing page live stats/impact
    // counters) need a socket too, via stats:update/leaderboard:update, even
    // for signed-out visitors. Per-user wiring below (room join, push
    // permission, notification refetch) still only runs when logged in.
    const sock = io(SOCKET_URL, { withCredentials: true });
    setActiveSocket(sock);

    sock.on('connect', () => {
      if (userId) sock.emit('join', userId, role);
    });

    if (userId) {
      // Best-effort: register this device for push delivery while the tab is
      // in the background or closed (no-ops silently if permission is denied).
      requestPushPermission();

      const refreshNotifications = (payload) => {
        dispatch(fetchNotifications({ page: 1, limit: 1 }));

        // Tab is backgrounded — surface an OS-level notification too.
        if (document.visibilityState === 'hidden') {
          showLocalNotification(payload?.title || 'SmartFood AI', {
            body: payload?.message || 'You have a new update.',
          });
        }
      };

      // Standard notification events → refetch unread count
      NOTIFICATION_EVENTS.forEach((e) => {
        if (REFETCH_EVENTS.has(e)) {
          sock.on(e, refreshNotifications);
        }
      });

      // QR scanned — inject inline notification without full refetch
      sock.on('qr:scanned', (payload) => {
        const donationIdShort = payload?.donationId?.slice(-6)?.toUpperCase() || '';
        dispatch(addNotification({
          _id: `qr-${Date.now()}`,
          type: 'qr_scanned',
          title: t('notifications.templates.qrScanned.title'),
          message: payload?.message || t('notifications.templates.qrScanned.message', { donationId: donationIdShort }),
          isRead: false,
          createdAt: new Date().toISOString(),
        }));
        if (document.visibilityState === 'hidden') {
          showLocalNotification(t('notifications.templates.qrScanned.title'), { body: payload?.message || t('notifications.templates.qrScanned.pushBody') });
        }
      });

      // Reward earned — dispatch to show RewardToast
      sock.on('reward:earned', (payload) => {
        const points = payload?.points || 0;
        dispatch(setRewardEarned({
          points,
          message: payload?.message || t('notifications.templates.rewardEarned.genericMessage'),
        }));
        dispatch(addNotification({
          _id: `reward-${Date.now()}`,
          type: 'reward_earned',
          title: t('notifications.templates.rewardEarned.title'),
          message: payload?.message || t('notifications.templates.rewardEarned.message', { points }),
          isRead: false,
          createdAt: new Date().toISOString(),
        }));
        if (document.visibilityState === 'hidden') {
          showLocalNotification(t('notifications.templates.rewardEarned.pushTitle'), {
            body: payload?.message || t('notifications.templates.rewardEarned.pushBody', { points }),
          });
        }
      });
    }

    // stats:update / leaderboard:update are intentionally unauthenticated —
    // Hero/LiveStats/Impact/Leaderboard subscribe directly via useSocket().

    timerRef.current = setTimeout(() => setSocket(sock), 0);

    return () => {
      clearTimeout(timerRef.current);
      if (userId) {
        NOTIFICATION_EVENTS.forEach((e) => sock.off(e));
        sock.off('reward:earned');
        sock.off('qr:scanned');
      }
      sock.disconnect();
      setActiveSocket(null);
      timerRef.current = setTimeout(() => setSocket(null), 0);
    };
  }, [userId, role, dispatch]);

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}
