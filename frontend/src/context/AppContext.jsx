import { useCallback, useEffect, useState } from 'react';
import { AppContext } from './useApp';
import { authService } from '../services/authService';
import { productService } from '../services/productService';
import { resetDemoDb } from '../services/store';

export function AppProvider({ children }) {
  const [session, setSession] = useState(() => authService.getCurrentSession());
  const [savedIds, setSavedIds] = useState(() => {
    const current = authService.getCurrentSession();
    return current?.user ? productService.getSavedIds(current.user.id) : [];
  });
  const [dataVersion, setDataVersion] = useState(0);
  const [toasts, setToasts] = useState([]);

  const refreshData = useCallback(() => {
    setDataVersion((v) => v + 1);
    const current = authService.getCurrentSession();
    setSession(current);
    setSavedIds(current?.user ? productService.getSavedIds(current.user.id) : []);
  }, []);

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

  const login = useCallback(
    async (credentials) => {
      const next = await authService.login(credentials);
      setSession(next);
      setSavedIds(next?.user ? productService.getSavedIds(next.user.id) : []);
      notify(`Signed in to Demo Preview as ${next.user.name} (${next.user.role}).`);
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
      setSession(next);
      setSavedIds(next?.user ? productService.getSavedIds(next.user.id) : []);
      setDataVersion((v) => v + 1);
      notify(`Account created in Demo Preview for ${next.user.name}!`);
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
    notify('Signed out of demonstration session.', 'info');
  }, [notify]);

  const toggleSaved = useCallback(
    (productId) => {
      const activeUserId = session?.user?.id || 'user-customer-1';
      const result = productService.toggleSavedProduct(activeUserId, productId);
      setSavedIds(result.ids);
      setDataVersion((v) => v + 1);
      notify(result.saved ? 'Saved to your customer wishlist.' : 'Removed from saved products.', 'info');
      return result;
    },
    [session, notify],
  );

  const resetAllDemoData = useCallback(() => {
    resetDemoDb();
    refreshData();
    notify('Demonstration database reset to default Karnataka sample records.', 'info');
  }, [refreshData, notify]);

  useEffect(() => {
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
