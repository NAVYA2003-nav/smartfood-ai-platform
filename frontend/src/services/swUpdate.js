// Service worker registration + update-detection pub/sub.
// Lets React components (UpdateToast) react when a new SW version
// has installed and is waiting to take over.

let waitingWorker = null;
const listeners = new Set();

function setWaiting(worker) {
  waitingWorker = worker;
  listeners.forEach((cb) => cb(worker));
}

export function registerSW() {
  if (!('serviceWorker' in navigator)) return;

  navigator.serviceWorker
    .register('/sw.js', { scope: '/' })
    .then((registration) => {
      // A worker was already waiting when this tab loaded (e.g. deploy
      // happened while the tab was open in the background)
      if (registration.waiting && navigator.serviceWorker.controller) {
        setWaiting(registration.waiting);
      }

      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            setWaiting(newWorker);
          }
        });
      });

      // Periodically poll for new versions
      setInterval(() => registration.update().catch(() => {}), 60 * 60 * 1000);
    })
    .catch((err) => console.warn('SW registration failed:', err));

  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  });
}

// Subscribe to update-availability. Calls back immediately if an update
// is already pending. Returns an unsubscribe function.
export function onUpdateAvailable(callback) {
  listeners.add(callback);
  if (waitingWorker) callback(waitingWorker);
  return () => listeners.delete(callback);
}

export function applyUpdate() {
  if (!waitingWorker) return;
  waitingWorker.postMessage({ type: 'SKIP_WAITING' });
}
