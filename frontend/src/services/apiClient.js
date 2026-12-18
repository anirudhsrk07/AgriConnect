import axios from 'axios';
import { env } from '../config/env';

/**
 * Centralized Axios client prepared for future FastAPI backend integration.
 * When VITE_USE_MOCK_DATA=true (default for academic demo), service modules
 * use the local Karnataka demonstration store instead of hitting unstarted backend ports.
 */
export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    try {
      const raw = localStorage.getItem('agriconnect_demo_session_v1');
      if (raw) {
        const session = JSON.parse(raw);
        if (session?.accessToken) {
          config.headers.Authorization = `Bearer ${session.accessToken}`;
        }
      }
    } catch {
      // Ignore storage read errors in restricted contexts
    }
    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = {
      status: error.response?.status || 0,
      message:
        error.response?.data?.detail ||
        error.response?.data?.message ||
        error.message ||
        'Unable to reach AgriConnect API server.',
      isNetworkError: !error.response,
    };
    return Promise.reject(normalized);
  },
);

export async function checkBackendHealth() {
  if (env.useMockData) {
    return {
      mode: 'demo',
      reachable: false,
      detail: 'Running on local Karnataka demonstration dataset (VITE_USE_MOCK_DATA=true).',
    };
  }
  try {
    const res = await apiClient.get('/health');
    return { mode: 'live', reachable: true, detail: res.data };
  } catch (err) {
    return { mode: 'fallback', reachable: false, detail: err.message };
  }
}
