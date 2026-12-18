import axios from 'axios';
import { env, isLiveMode } from '../config/env';
import { supabase } from './supabaseClient';

const rawBaseUrl = (env.apiBaseUrl || 'http://127.0.0.1:8000').trim().replace(/\/+$/, '');
export const apiOrigin = rawBaseUrl.replace(/\/api\/v1$/i, '');
export const apiV1BaseUrl = `${apiOrigin}/api/v1`;

export function extractApiErrorMessage(err, fallback = 'Request failed. Please try again.') {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((item) => item?.msg || JSON.stringify(item))
      .filter(Boolean)
      .join('; ');
  }
  return err?.response?.data?.message || err?.message || fallback;
}

export const apiClient = axios.create({
  baseURL: apiV1BaseUrl,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  async (config) => {
    try {
      if (isLiveMode) {
        if (supabase) {
          const { data } = await supabase.auth.getSession();
          const accessToken = data?.session?.access_token;
          if (accessToken) {
            config.headers.Authorization = `Bearer ${accessToken}`;
          }
        }
      } else {
        const raw = localStorage.getItem('agriconnect_demo_session_v1');
        if (raw) {
          const session = JSON.parse(raw);
          if (session?.accessToken) {
            config.headers.Authorization = `Bearer ${session.accessToken}`;
          }
        }
      }
    } catch {
      // Ignore token lookup errors; FastAPI enforces auth and returns 401 when required
    }
    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = extractApiErrorMessage(error);
    const enriched = error instanceof Error ? error : new Error(message);
    enriched.message = message;
    enriched.userMessage = message;
    enriched.status = error?.response?.status;
    return Promise.reject(enriched);
  },
);

export async function checkBackendHealth() {
  if (!isLiveMode) {
    return {
      status: 'demo',
      mode: 'mock',
      message: 'Running in labeled demonstration mode (VITE_USE_MOCK_DATA=true).',
    };
  }
  try {
    const res = await axios.get(`${apiOrigin}/health`, { timeout: 5000 });
    return res.data;
  } catch (err) {
    return {
      status: 'offline',
      mode: 'live',
      error: extractApiErrorMessage(err, 'FastAPI backend unreachable'),
    };
  }
}
