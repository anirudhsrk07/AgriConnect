import { env, isSupabaseConfigured } from '../config/env';

/**
 * Prepared Supabase integration adapter.
 *
 * To activate live Supabase Auth, PostgreSQL & Storage:
 * 1. Install: npm install @supabase/supabase-js
 * 2. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env.local
 * 3. Replace the adapter methods below with `createClient(env.supabaseUrl, env.supabaseAnonKey)`.
 */

export function getSupabaseStatus() {
  return {
    configured: isSupabaseConfigured,
    mode: isSupabaseConfigured ? 'supabase-live' : 'demo-preview',
    urlPresent: Boolean(env.supabaseUrl),
    anonKeyPresent: Boolean(env.supabaseAnonKey),
  };
}

export const supabaseAuthAdapter = {
  async signInWithPassword({ email }) {
    if (!isSupabaseConfigured) {
      throw new Error(
        'Supabase credentials are not configured. Using local demonstration session preview.',
      );
    }
    // Placeholder for: const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    return { user: { email }, provider: 'supabase' };
  },

  async signUp({ email, metadata }) {
    if (!isSupabaseConfigured) {
      throw new Error(
        'Supabase credentials are not configured. Using local demonstration registration preview.',
      );
    }
    // Placeholder for: const { data, error } = await supabase.auth.signUp({ email, password, options: { data: metadata } })
    return { user: { email, user_metadata: metadata }, provider: 'supabase' };
  },

  async signOut() {
    if (!isSupabaseConfigured) return { ok: true };
    return { ok: true };
  },

  async uploadProductImage(file) {
    if (!isSupabaseConfigured) {
      // In demo mode, convert uploaded image into an in-browser Data URL or Object URL
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve({ url: reader.result, storageMode: 'local-preview' });
        reader.onerror = () => reject(new Error('Failed to read selected image file.'));
        reader.readAsDataURL(file);
      });
    }
    // Placeholder for: supabase.storage.from('product-images').upload(...)
    return { url: '', storageMode: 'supabase-storage' };
  },
};
