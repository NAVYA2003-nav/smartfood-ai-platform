import { createContext, useContext, useEffect, useState } from 'react';

const PWAInstallContext = createContext({ canInstall: false, isStandalone: false, install: () => {} });

export function PWAInstallProvider({ children }) {
  // Seed from window.__pwaInstallEvent — early capture in main.jsx handles the
  // case where Chrome fires beforeinstallprompt before React mounts.
  const [deferredPrompt, setDeferredPrompt] = useState(() => window.__pwaInstallEvent ?? null);
  const [isStandalone, setIsStandalone] = useState(
    () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true // iOS Safari standalone
  );

  useEffect(() => {
    // Handle future beforeinstallprompt events (e.g., after a SW update or
    // first eligibility check) and the synthetic 'pwainstallready' event that
    // main.jsx dispatches when the real event fires before React mounts.
    const onPrompt = (e) => {
      if (e.preventDefault) e.preventDefault();
      // Always prefer the stored raw event; the synthetic one carries no prompt.
      setDeferredPrompt(window.__pwaInstallEvent ?? e);
    };
    const onInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('pwainstallready', onPrompt);
    window.addEventListener('appinstalled', onInstalled);

    // Track display-mode changes (e.g., user opens from OS home screen later)
    const mq = window.matchMedia('(display-mode: standalone)');
    const onMqChange = (e) => setIsStandalone(e.matches);
    mq.addEventListener('change', onMqChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('pwainstallready', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      mq.removeEventListener('change', onMqChange);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    return outcome === 'accepted';
  };

  return (
    <PWAInstallContext.Provider value={{ canInstall: !!deferredPrompt, isStandalone, install }}>
      {children}
    </PWAInstallContext.Provider>
  );
}

export const usePWAInstall = () => useContext(PWAInstallContext);
