import { isLiveMode, isSupabaseConfigured } from '../config/env';
import { readDemoDb, writeDemoDb } from './store';
import { supabaseAuthAdapter } from './supabaseClient';

const SESSION_KEY = 'agriconnect_demo_session_v1';

/**
 * Preview role accounts for one-click academic demonstration.
 * NOTE: Active ONLY when VITE_USE_MOCK_DATA=true. Never used in live mode.
 */
export const DEMO_PREVIEW_ACCOUNTS = [
  {
    id: 'user-customer-1',
    role: 'customer',
    label: 'Customer / Retailer Demo',
    name: 'Ananya Deshpande',
    subtitle: 'Namma Fresh Greens · Indiranagar, Bengaluru',
    email: 'ananya.buyer@demo.agriconnect.in',
  },
  {
    id: 'user-farmer-1',
    role: 'farmer',
    farmerId: 'farmer-1',
    label: 'Farmer Demo (Kolar)',
    name: 'Manjunath Reddy',
    subtitle: 'Mulbagal SunFarms · Kolar (563131)',
    email: 'manjunath.reddy@demo.agriconnect.in',
  },
  {
    id: 'user-admin-1',
    role: 'admin',
    label: 'Admin Moderator Demo',
    name: 'Dr. Raghavendra Rao',
    subtitle: 'AgriConnect Governance Desk · Bengaluru',
    email: 'admin@demo.agriconnect.in',
  },
];

export function getStoredSession() {
  if (isLiveMode) return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(session) {
  if (isLiveMode) return session;
  try {
    if (session) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage issues
  }
  return session;
}

export const authService = {
  getAuthMode() {
    if (isLiveMode) {
      return isSupabaseConfigured ? 'supabase' : 'misconfigured-live';
    }
    return 'demo-preview';
  },

  getCurrentSession() {
    if (isLiveMode) return null;
    return getStoredSession();
  },

  async restoreSession() {
    if (isLiveMode) {
      // Live mode: exclusively restore from Supabase Auth; never fall back to mock
      return supabaseAuthAdapter.restoreSession();
    }
    return getStoredSession();
  },

  async login({ email, password, role }) {
    if (!email || !password) {
      throw new Error('Please enter both email address and password.');
    }

    if (isLiveMode) {
      return supabaseAuthAdapter.signInWithPassword({ email, password });
    }

    // Demonstration session lookup (non-production preview)
    const db = readDemoDb();
    const normalizedEmail = email.trim().toLowerCase();
    let user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!user) {
      const selectedRole = role || 'customer';
      user = {
        id: `demo-${selectedRole}-${Date.now()}`,
        name: normalizedEmail.split('@')[0].replace(/[._]/g, ' '),
        email: normalizedEmail,
        phone: '+91 98450 00000',
        role: selectedRole,
        farmerId: selectedRole === 'farmer' ? 'farmer-1' : undefined,
        buyerSegment: selectedRole === 'farmer' ? 'Producer' : 'Consumer',
        organization: selectedRole === 'farmer' ? 'Demo Karnataka Farm' : 'Direct Buyer',
        district: selectedRole === 'farmer' ? 'Kolar' : 'Bengaluru Urban',
        pinCode: selectedRole === 'farmer' ? '563131' : '560001',
        address: 'Karnataka Demonstration Account',
        status: 'Active',
        joinedAt: new Date().toISOString().slice(0, 10),
      };
    }

    if (user.status === 'Suspended') {
      throw new Error('This demonstration account is currently suspended in Admin moderation.');
    }

    return saveSession({
      user,
      authMode: 'demo-preview',
      isProductionAuth: false,
      signedInAt: new Date().toISOString(),
    });
  },

  async loginWithDemoAccount(accountId) {
    if (isLiveMode) {
      throw new Error('Demonstration role accounts are disabled in live mode.');
    }
    const db = readDemoDb();
    const user = db.users.find((u) => u.id === accountId);
    if (!user) {
      throw new Error('Selected demonstration account was not found.');
    }
    return saveSession({
      user,
      authMode: 'demo-preview',
      isProductionAuth: false,
      signedInAt: new Date().toISOString(),
    });
  },

  async register(formData) {
    const {
      name,
      email,
      phone,
      password,
      role,
      buyerSegment,
      farmName,
      district,
      taluk,
      pinCode,
      address,
    } = formData;

    if (isLiveMode) {
      return supabaseAuthAdapter.signUp({
        email,
        password,
        metadata: {
          name,
          phone,
          role: role === 'farmer' ? 'farmer' : 'customer',
          buyerSegment,
          farmName,
          district,
          taluk,
          pinCode,
          address,
        },
      });
    }

    const db = readDemoDb();
    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error('An account with this email already exists in the demonstration store.');
    }

    const safeRole = role === 'farmer' ? 'farmer' : 'customer';
    const userId = `user-${safeRole}-${Date.now()}`;
    let farmerId;

    if (safeRole === 'farmer') {
      farmerId = `farmer-${Date.now()}`;
      const newFarmer = {
        id: farmerId,
        name: name.trim(),
        farmName: farmName?.trim() || `${name.trim()} Farm`,
        email: normalizedEmail,
        phone: phone?.trim() || '+91 98450 12345',
        village: taluk?.trim() || district,
        taluk: taluk?.trim() || district,
        district: district || 'Mandya',
        pinCode: pinCode?.trim() || '571401',
        coordinates: { lat: 12.5218, lng: 76.8951 },
        acreage: '8 Acres',
        farmingMethod: 'Direct Farm-Gate Supply',
        certifications: ['Newly Registered (Pending Field Verification)'],
        verified: false,
        verificationStatus: 'Pending',
        rating: 5.0,
        fulfilledOrders: 0,
        joinedAt: new Date().toISOString().slice(0, 10),
        bio: 'Local Karnataka grower registered for direct buyer discovery.',
        primaryCrops: ['Seasonal Produce'],
      };
      db.farmers.unshift(newFarmer);
    }

    const newUser = {
      id: userId,
      name: name.trim(),
      email: normalizedEmail,
      phone: phone?.trim() || '+91 98450 12345',
      role: safeRole,
      farmerId,
      buyerSegment: safeRole === 'farmer' ? 'Producer' : buyerSegment || 'Consumer',
      organization: safeRole === 'farmer' ? farmName?.trim() || `${name.trim()} Farm` : 'Direct Buyer',
      district: district || 'Bengaluru Urban',
      pinCode: pinCode?.trim() || '560001',
      address: address?.trim() || `${taluk ? `${taluk}, ` : ''}${district || 'Karnataka'}`,
      status: 'Active',
      joinedAt: new Date().toISOString().slice(0, 10),
    };

    db.users.unshift(newUser);
    writeDemoDb(db);

    return saveSession({
      user: newUser,
      authMode: 'demo-preview',
      isProductionAuth: false,
      signedInAt: new Date().toISOString(),
    });
  },

  async updateProfile(userId, updates) {
    if (isLiveMode) {
      return supabaseAuthAdapter.updateProfile(userId, updates);
    }

    const db = readDemoDb();
    const idx = db.users.findIndex((u) => u.id === userId);
    let updatedUser = null;

    if (idx !== -1) {
      db.users[idx] = { ...db.users[idx], ...updates };
      updatedUser = db.users[idx];
      if (updatedUser.farmerId) {
        const fIdx = db.farmers.findIndex((f) => f.id === updatedUser.farmerId);
        if (fIdx !== -1) {
          db.farmers[fIdx] = {
            ...db.farmers[fIdx],
            name: updates.name ?? db.farmers[fIdx].name,
            phone: updates.phone ?? db.farmers[fIdx].phone,
            district: updates.district ?? db.farmers[fIdx].district,
            pinCode: updates.pinCode ?? db.farmers[fIdx].pinCode,
            farmName: updates.organization ?? updates.farmName ?? db.farmers[fIdx].farmName,
            taluk: updates.taluk ?? db.farmers[fIdx].taluk,
            bio: updates.bio ?? db.farmers[fIdx].bio,
            acreage: updates.acreage ?? db.farmers[fIdx].acreage,
            farmingMethod: updates.farmingMethod ?? db.farmers[fIdx].farmingMethod,
          };
        }
      }
      writeDemoDb(db);
    }

    const session = getStoredSession();
    if (session && session.user.id === userId) {
      const nextSession = {
        ...session,
        user: updatedUser || { ...session.user, ...updates },
      };
      return saveSession(nextSession);
    }
    return session;
  },

  async logout() {
    if (isLiveMode) {
      await supabaseAuthAdapter.signOut();
      return;
    }
    saveSession(null);
  },
};
