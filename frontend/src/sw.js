/**
 * SmartFood AI — Service Worker (source)
 *
 * vite-plugin-pwa (injectManifest strategy) replaces `self.__WB_MANIFEST`
 * with the list of built assets at build time, enabling full offline support.
 *
 * Caching strategies:
 *  • App shell / built assets  → precached by Workbox
 *  • HTML navigation           → network-first (SPA shell fallback)
 *  • API (/api/*)              → network-only  (never cache live data)
 *  • Static assets (img/font)  → cache-first with 30-day expiry
 *  • Push + notification click → handled below
 */

import { clientsClaim } from 'workbox-core';
import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { NetworkFirst, CacheFirst, NetworkOnly } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';

// ── Precache all build assets injected by vite-plugin-pwa ────────────────────
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// Take control of all tabs immediately when a new SW is activated
self.skipWaiting();
clientsClaim();

// ── API calls: network-only — never serve stale data ─────────────────────────
registerRoute(
  ({ url }) => url.pathname.startsWith('/api/'),
  new NetworkOnly(),
);

// ── Navigation: SPA shell (network-first → precached index.html fallback) ────
registerRoute(
  new NavigationRoute(createHandlerBoundToURL('/index.html')),
);

// ── Static assets (images, fonts, icons): cache-first, 30-day expiry ─────────
registerRoute(
  ({ request }) =>
    request.destination === 'image' ||
    request.destination === 'font',
  new CacheFirst({
    cacheName: 'static-assets',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 100, maxAgeSeconds: 30 * 24 * 60 * 60 }),
    ],
  }),
);

// ── Message: honour explicit skip-waiting requests from the UI ────────────────
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

// ── Push: display incoming notification ──────────────────────────────────────
self.addEventListener('push', (event) => {
  let payload = { title: 'SmartFood AI', body: 'You have a new notification.', data: {} };
  if (event.data) {
    try { payload = { ...payload, ...event.data.json() }; }
    catch { payload.body = event.data.text(); }
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body:  payload.body,
      icon:  '/icons/icon-192.png',
      badge: '/icons/icon-96.png',
      data:  payload.data || {},
      tag:   payload.data?.tag,
    })
  );
});

// ── Notification click: focus or open the target URL ─────────────────────────
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (new URL(client.url).origin === self.location.origin && 'focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      return clients.openWindow(targetUrl);
    })
  );
});
