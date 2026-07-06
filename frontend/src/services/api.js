import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

const ACCESS_TOKEN_KEY = 'sf_access_token';

export const getStoredAccessToken = () => localStorage.getItem(ACCESS_TOKEN_KEY);
export const setStoredAccessToken = (token) => {
  if (token) localStorage.setItem(ACCESS_TOKEN_KEY, token);
  else localStorage.removeItem(ACCESS_TOKEN_KEY);
};

// Tracks every in-flight request's AbortController so logout can cancel them
// instantly instead of letting stale dashboard/polling requests keep running
// (and racing the 401-refresh interceptor below) after the session is gone.
const pendingControllers = new Set();

export const cancelPendingRequests = () => {
  pendingControllers.forEach((controller) => controller.abort());
  pendingControllers.clear();
};

// Attach the bearer token (if present) to every outgoing request
api.interceptors.request.use((config) => {
  const token = getStoredAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (!config.signal) {
    const controller = new AbortController();
    config.signal = controller.signal;
    config._controller = controller;
    pendingControllers.add(controller);
  }
  return config;
});

const untrack = (config) => {
  if (config?._controller) pendingControllers.delete(config._controller);
};

let refreshPromise = null;

// On a 401, try exactly one silent refresh-and-retry per request before giving up.
api.interceptors.response.use(
  (response) => {
    untrack(response.config);
    return response;
  },
  async (error) => {
    const { response, config } = error;
    untrack(config);

    if (!response || response.status !== 401 || config._retried || config.url?.includes('/auth/refresh')) {
      return Promise.reject(error);
    }

    config._retried = true;

    try {
      if (!refreshPromise) {
        refreshPromise = api.post('/auth/refresh').finally(() => {
          refreshPromise = null;
        });
      }
      const { data } = await refreshPromise;
      setStoredAccessToken(data.accessToken);
      config.headers.Authorization = `Bearer ${data.accessToken}`;
      // Let the request interceptor issue a fresh AbortController for the
      // retry so it's tracked for cancellation like any other request.
      delete config._controller;
      config.signal = undefined;
      return api(config);
    } catch {
      setStoredAccessToken(null);
      return Promise.reject(error);
    }
  }
);

export default api;
