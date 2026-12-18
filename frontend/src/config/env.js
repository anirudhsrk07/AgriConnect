/**
 * Centralized environment configuration for AgriConnect.
 * Reads Vite public variables without hardcoding any credentials or secrets.
 * Note: Only VITE_SUPABASE_ANON_KEY (public anon key) belongs in the frontend;
 * NEVER expose a Supabase service_role key to client-side code.
 */
export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000',
  supabaseUrl: (import.meta.env.VITE_SUPABASE_URL || '').trim(),
  supabaseAnonKey: (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim(),
  useMockData: import.meta.env.VITE_USE_MOCK_DATA !== 'false',
};

export const isLiveMode = !env.useMockData;
export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseAnonKey);
export const isFastApiConfigured = Boolean(import.meta.env.VITE_API_BASE_URL) && isLiveMode;
