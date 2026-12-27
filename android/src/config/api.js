import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Default host set to current Wi-Fi LAN IP (192.168.1.10:8000) for instant mobile access
// Can also be configured dynamically from the app's Profile screen
export const DEFAULT_BASE_URL = 'http://192.168.1.10:8000';

let currentBaseUrl = DEFAULT_BASE_URL;

export const setApiBaseUrl = async (url) => {
  currentBaseUrl = url.replace(/\/+$/, '');
  await AsyncStorage.setItem('freefinance_api_url', currentBaseUrl);
  api.defaults.baseURL = currentBaseUrl;
};

export const getApiBaseUrl = () => currentBaseUrl;

const api = axios.create({
  baseURL: currentBaseUrl,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Load saved custom IP/domain on app launch if any
AsyncStorage.getItem('freefinance_api_url').then((saved) => {
  if (saved) {
    currentBaseUrl = saved;
    api.defaults.baseURL = saved;
  }
});

// Request interceptor: Inject Bearer JWT Token
api.interceptors.request.use(
  async (config) => {
    try {
      const tokensStr = await AsyncStorage.getItem('freefinance_auth_tokens');
      if (tokensStr) {
        const tokens = JSON.parse(tokensStr);
        if (tokens?.access) {
          config.headers.Authorization = `Bearer ${tokens.access}`;
        }
      } else {
        // In guest mode, attach locally stored Groq API key for /rag/ requests
        if (config.url && config.url.includes('/rag/')) {
          const guestGroqKey = await AsyncStorage.getItem('freefinance_groq_api_key');
          if (guestGroqKey) {
            config.headers['X-Groq-Api-Key'] = guestGroqKey;
          }
        }
      }
    } catch (e) {
      console.warn('Error reading auth token:', e);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: Auto Refresh on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const tokensStr = await AsyncStorage.getItem('freefinance_auth_tokens');
        if (tokensStr) {
          const tokens = JSON.parse(tokensStr);
          if (tokens?.refresh) {
            const refreshRes = await axios.post(`${currentBaseUrl}/api/token/refresh/`, {
              refresh: tokens.refresh,
            });
            if (refreshRes.data?.access) {
              tokens.access = refreshRes.data.access;
              await AsyncStorage.setItem('freefinance_auth_tokens', JSON.stringify(tokens));
              originalRequest.headers.Authorization = `Bearer ${tokens.access}`;
              return api(originalRequest);
            }
          }
        }
      } catch (refreshErr) {
        // Refresh token expired - clear stored auth
        await AsyncStorage.removeItem('freefinance_auth_tokens');
        await AsyncStorage.removeItem('freefinance_user');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
