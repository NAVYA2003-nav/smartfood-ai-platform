/**
 * Web push notification service.
 * Uses the Browser Notifications API (no Firebase SDK required).
 * Gracefully no-ops when the user hasn't granted permission.
 */
import api from './api';

const STORAGE_KEY = 'sf_push_subscribed';

/**
 * Request notification permission and register the service worker subscription.
 * Call this on an explicit user action (button click), not on page load.
 */
export const requestPushPermission = async () => {
  if (!('Notification' in window) || !('serviceWorker' in navigator)) {
    console.info('[push] Browser does not support notifications');
    return false;
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    console.info('[push] Notification permission denied');
    return false;
  }

  try {
    // getRegistration() resolves immediately (or to undefined) — unlike
    // `.ready`, which never resolves if no service worker is registered
    // (e.g. in dev mode, where the SW only registers in production builds).
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) {
      console.info('[push] No service worker registered — skipping subscription');
      return false;
    }

    // Check if already subscribed
    let sub = await reg.pushManager.getSubscription();

    if (!sub) {
      const vapidKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;
      if (!vapidKey) {
        // No VAPID key configured — still show in-tab notifications
        console.info('[push] VAPID key not configured — skipping SW subscription');
        localStorage.setItem(STORAGE_KEY, 'basic');
        return true;
      }

      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });
    }

    // Register with backend
    await api.post('/push/register', {
      token: JSON.stringify(sub),
      platform: 'web',
    });

    localStorage.setItem(STORAGE_KEY, 'subscribed');
    return true;
  } catch (err) {
    console.warn('[push] Failed to subscribe:', err.message);
    return false;
  }
};

/**
 * Show a local (in-tab) notification — works without SW subscription.
 */
export const showLocalNotification = (title, options = {}) => {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  new Notification(title, {
    icon: '/favicon.svg',
    badge: '/favicon.svg',
    ...options,
  });
};

/**
 * Unsubscribe from push notifications.
 */
export const unsubscribePush = async () => {
  try {
    if (!('serviceWorker' in navigator)) return;
    // getRegistration() resolves immediately (or to undefined) — unlike
    // `.ready`, which never resolves if no service worker is registered
    // (e.g. in dev mode), which would otherwise hang the logout flow forever.
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await api.delete('/push/unregister', { data: { token: JSON.stringify(sub) } });
      await sub.unsubscribe();
    }
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.warn('[push] Unsubscribe failed:', err.message);
  }
};

export const isPushSubscribed = () => !!localStorage.getItem(STORAGE_KEY);
export const isPushSupported = () => 'Notification' in window && 'serviceWorker' in navigator;

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}
