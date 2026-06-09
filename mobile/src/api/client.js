import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// Android emulator: 10.0.2.2 → physical device: set your LAN IP via EXPO_PUBLIC_API_URL
export const BASE_URL = process.env.EXPO_PUBLIC_API_URL
  || (__DEV__ ? 'http://10.0.2.2:5000/api' : 'https://api.smartfoodai.com/api');

const client = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

const TOKEN_KEY = 'sf_access_token';

export const getToken = () => SecureStore.getItemAsync(TOKEN_KEY);
export const setToken = (t) => SecureStore.setItemAsync(TOKEN_KEY, t);
export const clearToken = () => SecureStore.deleteItemAsync(TOKEN_KEY);

// Attach token to every request
client.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401, attempt silent refresh then retry once
client.interceptors.response.use(
  (r) => r,
  async (error) => {
    const { response, config } = error;
    if (response?.status === 401 && !config._retried) {
      config._retried = true;
      try {
        const { data } = await client.post('/auth/refresh');
        await setToken(data.accessToken);
        config.headers.Authorization = `Bearer ${data.accessToken}`;
        return client(config);
      } catch {
        await clearToken();
      }
    }
    return Promise.reject(error);
  }
);

export default client;
