import { useCallback, useEffect, useState } from 'react';
import { AppContext } from './useApp';
import { isLiveMode, isSupabaseConfigured } from '../config/env';
import { authService } from '../services/authService';
import { productService } from '../services/productService';
import { resetDemoDb } from '../services/store';
import { supabaseAuthAdapter } from '../services/supabaseClient';

export function AppProvider({ children }) {
  const [session, setSession] = useState(() => (isLiveMode ? null : authService.getCurrentSession()));
  const [authLoading, setAuthLoading] = useState(() => isLiveMode);
  const [savedIds, setSavedIds] = useState(() => {
    if (isLiveMode) return [];
    const current = authService.getCurrentSession();
    return current?.user ? productService.getSavedIds(current.user.id) : [];
  });
  const [dataVersion, setDataVersion] = useState(0);
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshData = useCallback(() => {
    setDataVersion((v) => v + 1);
    if (!isLiveMode) {
      const current = authService.getCurrentSession();
      setSession(current);
      setSavedIds(current?.user ? productService.getSavedIds(current.user.id) : []);
    }
  }, []);

  // Live mode: restore Supabase Auth session on mount and listen to auth state changes
  useEffect(() => {
    if (!isLiveMode) return undefined;

    let active = true;
    const hydrate = async () => {
      if (!isSupabaseConfigured) {
        if (active) setAuthLoading(false);
        return;
      }
      try {
        const restored = await authService.restoreSession();
        if (!active) return;
        setSession(restored);
        if (restored?.user) {
          const ids = await productService.fetchSavedIds(restored.user.id);
          if (active) setSavedIds(ids);
        } else {
          setSavedIds([]);
        }
      } catch (err) {
        if (active) {
          setSession(null);
          setSavedIds([]);
          notify(err.message || 'Unable to restore session.', 'error');
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    };

    hydrate();

    const unsubscribe = supabaseAuthAdapter.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setSession(null);
        setSavedIds([]);
      } else if (event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN') {
        hydrate();
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [notify]);

  const login = useCallback(
    async (credentials) => {
      const next = await authService.login(credentials);
      setSession(next);
      if (isLiveMode && next?.user) {
        const ids = await productService.fetchSavedIds(next.user.id);
        setSavedIds(ids);
        notify(`Signed in as ${next.user.name} (${next.user.role}).`);
      } else {
        setSavedIds(next?.user ? productService.getSavedIds(next.user.id) : []);
        notify(`Signed in to Demo Preview as ${next.user.name} (${next.user.role}).`);
      }
      return next;
    },
    [notify],
  );

  const loginAsDemo = useCallback(
    async (accountId) => {
      const next = await authService.loginWithDemoAccount(accountId);
      setSession(next);
      setSavedIds(next?.user ? productService.getSavedIds(next.user.id) : []);
      notify(`Switched Demo Session to ${next.user.name}.`);
      return next;
    },
    [notify],
  );

  const register = useCallback(
    async (formData) => {
      const next = await authService.register(formData);
      if (next?.requiresEmailConfirmation) {
        notify(`Verification link sent to ${next.email}. Please confirm your email to sign in.`, 'info');
        return next;
      }
      setSession(next);
      setSavedIds(next?.user && !isLiveMode ? productService.getSavedIds(next.user.id) : []);
      setDataVersion((v) => v + 1);
      notify(
        isLiveMode
          ? `Account created for ${next.user.name}!`
          : `Account created in Demo Preview for ${next.user.name}!`,
      );
      return next;
    },
    [notify],
  );

  const updateUserProfile = useCallback(
    async (updates) => {
      if (!session?.user) return null;
      const next = await authService.updateProfile(session.user.id, updates);
      setSession(next);
      setDataVersion((v) => v + 1);
      notify('Profile settings saved.');
      return next;
    },
    [session, notify],
  );

  const logout = useCallback(async () => {
    await authService.logout();
    setSession(null);
    setSavedIds([]);
    notify(isLiveMode ? 'Signed out.' : 'Signed out of demonstration session.', 'info');
  }, [notify]);

  const toggleSaved = useCallback(
    async (productId) => {
      if (isLiveMode) {
        if (!session?.user) {
          notify('Please sign in to save products to your account.', 'error');
          return { saved: false, ids: savedIds };
        }
        const currentlySaved = savedIds.includes(productId);
        const result = await productService.toggleSavedProductAsync(
          session.user.id,
          productId,
          currentlySaved,
        );
        setSavedIds(result.ids);
        setDataVersion((v) => v + 1);
        notify(result.saved ? 'Saved to your customer wishlist.' : 'Removed from saved products.', 'info');
        return result;
      }

      const activeUserId = session?.user?.id || 'user-customer-1';
      const result = productService.toggleSavedProduct(activeUserId, productId);
      setSavedIds(result.ids);
      setDataVersion((v) => v + 1);
      notify(result.saved ? 'Saved to your customer wishlist.' : 'Removed from saved products.', 'info');
      return result;
    },
    [session, savedIds, notify],
  );

  const resetAllDemoData = useCallback(() => {
    if (isLiveMode) return;
    resetDemoDb();
    refreshData();
    notify('Demonstration database reset to default Karnataka sample records.', 'info');
  }, [refreshData, notify]);

  useEffect(() => {
    if (isLiveMode) return undefined;
    const onStorage = () => refreshData();
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [refreshData]);

  return (
    <AppContext.Provider
      value={{
        session,
        user: session?.user || null,
        isAuthenticated: Boolean(session?.user),
        authLoading,
        isLiveMode,
        savedIds,
        dataVersion,
        refreshData,
        login,
        loginAsDemo,
        register,
        updateUserProfile,
        logout,
        toggleSaved,
        resetAllDemoData,
        notify,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
