import './i18n/index.js';
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import './index.css'
import { initSentry } from './config/sentry'
import store from './store'
import App from './App.jsx'
import { ToastProvider } from './components/common/Toast'
import { SocketProvider } from './contexts/SocketContext'
import { PWAInstallProvider } from './contexts/PWAInstallContext'
import { registerSW } from './services/swUpdate'

initSentry()

// Capture beforeinstallprompt BEFORE React renders.
// Chrome may fire this synchronously on page load, before any useEffect hook
// can attach. Storing it on window lets PWAInstallContext pick it up on mount.
window.__pwaInstallEvent = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__pwaInstallEvent = e;
  window.dispatchEvent(new CustomEvent('pwainstallready'));
});

// Register the service worker in production AND on localhost (for testing).
// On other origins in dev (e.g. non-localhost preview) skip registration.
const isLocalhost = window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1';
if ('serviceWorker' in navigator && (import.meta.env.PROD || isLocalhost)) {
  window.addEventListener('load', registerSW);
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HelmetProvider>
      <Provider store={store}>
        <BrowserRouter>
          <PWAInstallProvider>
            <ToastProvider>
              <SocketProvider>
                <App />
              </SocketProvider>
            </ToastProvider>
          </PWAInstallProvider>
        </BrowserRouter>
      </Provider>
    </HelmetProvider>
  </StrictMode>,
)
