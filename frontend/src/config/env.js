/**
 * Centralized environment configuration for AgriConnect.
 * Reads Vite public variables without hardcoding any credentials or secrets.
 */
export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  useMockData: import.meta.env.VITE_USE_MOCK_DATA !== 'false',
};

export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseAnonKey);
export const isFastApiConfigured = Boolean(import.meta.env.VITE_API_BASE_URL) && !env.useMockData;
