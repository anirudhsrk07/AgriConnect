import { createClient } from '@supabase/supabase-js';
import { env, isLiveMode, isSupabaseConfigured } from '../config/env';
import { mapProfileRowToUser } from './mappers';

const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB (matches database/storage.sql)

export const supabase = isSupabaseConfigured
  ? createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function requireSupabaseClient() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env.local.',
    );
  }
  return supabase;
}

export function getSupabaseStatus() {
  return {
    configured: isSupabaseConfigured,
    liveMode: isLiveMode,
    mode: isLiveMode
      ? isSupabaseConfigured
        ? 'supabase-live'
        : 'misconfigured-live'
      : 'demo-preview',
    urlPresent: Boolean(env.supabaseUrl),
    anonKeyPresent: Boolean(env.supabaseAnonKey),
  };
}

export async function fetchProfileAndFarmer(userId, fallbackEmail = '') {
  const client = requireSupabaseClient();

  const { data: profile, error: profileErr } = await client
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (profileErr) {
    throw new Error(profileErr.message || 'Failed to load user profile.');
  }

  if (!profile) {
    throw new Error(
      `No profile row found for authenticated user ${fallbackEmail || userId}. Ensure database/schema.sql triggers are installed.`,
    );
  }

  if (profile.status === 'Suspended') {
    await client.auth.signOut();
    throw new Error('This account has been suspended by an administrator.');
  }

  let farmer = null;
  if (profile.role === 'farmer') {
    const { data: farmerRows, error: farmerErr } = await client.rpc('get_my_farmer_profile');

    if (farmerErr) {
      throw new Error(farmerErr.message || 'Failed to load farmer profile.');
    }
    farmer = Array.isArray(farmerRows) ? farmerRows[0] || null : farmerRows || null;
  }

  return {
    user: mapProfileRowToUser(profile, farmer),
    farmer,
  };
}

export const supabaseAuthAdapter = {
  async signInWithPassword({ email, password }) {
    const client = requireSupabaseClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      throw new Error(error.message || 'Invalid email or password.');
    }
    if (!data?.user || !data?.session) {
      throw new Error('Authentication did not return an active session.');
    }

    const { user } = await fetchProfileAndFarmer(data.user.id, data.user.email);
    return {
      user,
      accessToken: data.session.access_token,
      authMode: 'supabase',
      isProductionAuth: true,
      signedInAt: new Date().toISOString(),
    };
  },

  async signUp({ email, password, metadata }) {
    const client = requireSupabaseClient();
    const safeRole = metadata?.role === 'farmer' ? 'farmer' : 'customer';

    const { data, error } = await client.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: metadata?.name?.trim(),
          role: safeRole,
          buyer_segment: safeRole === 'farmer' ? 'Producer' : metadata?.buyerSegment || 'Consumer',
          phone: metadata?.phone?.trim() || '',
          farm_name: metadata?.farmName?.trim() || '',
          district: metadata?.district || 'Bengaluru Urban',
          taluk: metadata?.taluk?.trim() || '',
          pin_code: metadata?.pinCode?.trim() || '',
          address: metadata?.address?.trim() || '',
        },
      },
    });

    if (error) {
      throw new Error(error.message || 'Registration failed.');
    }

    // If Supabase email confirmation is enabled, session is null until email is verified
    if (!data?.session || !data?.user) {
      return {
        user: null,
        requiresEmailConfirmation: true,
        email: email.trim(),
        authMode: 'supabase',
        isProductionAuth: true,
      };
    }

    const { user } = await fetchProfileAndFarmer(data.user.id, data.user.email);
    return {
      user,
      accessToken: data.session.access_token,
      requiresEmailConfirmation: false,
      authMode: 'supabase',
      isProductionAuth: true,
      signedInAt: new Date().toISOString(),
    };
  },

  async restoreSession() {
    const client = requireSupabaseClient();
    const { data, error } = await client.auth.getSession();
    if (error) {
      throw new Error(error.message || 'Could not restore Supabase session.');
    }
    if (!data?.session?.user) {
      return null;
    }
    const { user } = await fetchProfileAndFarmer(data.session.user.id, data.session.user.email);
    return {
      user,
      accessToken: data.session.access_token,
      authMode: 'supabase',
      isProductionAuth: true,
      signedInAt: new Date().toISOString(),
    };
  },

  onAuthStateChange(callback) {
    if (!supabase) return () => {};
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      callback(event, session);
    });
    return () => data.subscription.unsubscribe();
  },

  async updateProfile(userId, updates) {
    const client = requireSupabaseClient();

    // Never allow client-side role or status updates (also enforced by DB trigger)
    const profilePatch = {
      full_name: updates.name?.trim(),
      phone: updates.phone?.trim(),
      buyer_segment: updates.buyerSegment,
      organization: updates.organization?.trim() || updates.farmName?.trim(),
      district: updates.district,
      taluk: updates.taluk?.trim(),
      pin_code: updates.pinCode?.trim(),
      address: updates.address?.trim(),
    };

    Object.keys(profilePatch).forEach((k) => {
      if (profilePatch[k] === undefined) delete profilePatch[k];
    });

    const { error: pErr } = await client
      .from('profiles')
      .update(profilePatch)
      .eq('id', userId);

    if (pErr) throw new Error(pErr.message || 'Failed to update profile.');

    if (
      updates.farmName !== undefined ||
      updates.bio !== undefined ||
      updates.acreage !== undefined ||
      updates.farmingMethod !== undefined ||
      updates.taluk !== undefined ||
      updates.district !== undefined ||
      updates.pinCode !== undefined
    ) {
      const farmerPatch = {
        owner_name: updates.name?.trim(),
        farm_name: updates.farmName?.trim() || updates.organization?.trim(),
        phone: updates.phone?.trim(),
        district: updates.district,
        taluk: updates.taluk?.trim(),
        pin_code: updates.pinCode?.trim(),
        acreage: updates.acreage?.trim(),
        farming_method: updates.farmingMethod?.trim(),
        bio: updates.bio?.trim(),
      };
      Object.keys(farmerPatch).forEach((k) => {
        if (farmerPatch[k] === undefined) delete farmerPatch[k];
      });

      const { error: fErr } = await client
        .from('farmers')
        .update(farmerPatch)
        .eq('user_id', userId);

      if (fErr) throw new Error(fErr.message || 'Failed to update farmer profile.');
    }

    const { user } = await fetchProfileAndFarmer(userId);
    return {
      user,
      authMode: 'supabase',
      isProductionAuth: true,
    };
  },

  async signOut() {
    if (!supabase) return { ok: true };
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message || 'Sign out failed.');
    return { ok: true };
  },

  async uploadProductImage(file, userId) {
    if (!file) throw new Error('No image file selected.');
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
      throw new Error('Unsupported file type. Please upload a JPEG, PNG, or WebP image.');
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error('Image exceeds the 5 MB size limit.');
    }

    if (!isLiveMode && !isSupabaseConfigured) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve({ url: reader.result, storageMode: 'local-preview' });
        reader.onerror = () => reject(new Error('Failed to read selected image file.'));
        reader.readAsDataURL(file);
      });
    }

    const client = requireSupabaseClient();
    const { data: sessionData } = await client.auth.getSession();
    const ownerFolder = sessionData?.session?.user?.id || userId;
    if (!ownerFolder) {
      throw new Error('You must be signed in as a farmer to upload product images.');
    }

    const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg';
    const objectPath = `${ownerFolder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

    const { error: uploadErr } = await client.storage
      .from('product-images')
      .upload(objectPath, file, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) {
      throw new Error(uploadErr.message || 'Failed to upload image to product-images bucket.');
    }

    const { data: publicUrlData } = client.storage
      .from('product-images')
      .getPublicUrl(objectPath);

    return {
      url: publicUrlData.publicUrl,
      path: objectPath,
      storageMode: 'supabase-storage',
    };
  },
};
