import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import { setUnauthorizedHandler } from '../services/api';

const AuthContext = createContext(null);
const ADMIN_ROLES = new Set(['super_admin', 'admin', 'staff']);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const res = await authService.getSession();
      const nextUser = res.data?.authenticated ? res.data?.user || null : null;
      setUser(nextUser);
      return nextUser;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setSessionExpired(true);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const login = useCallback(async (credentials) => {
    const res = await authService.login(credentials);
    const loggedInUser = res.data?.user || null;
    setUser(loggedInUser);
    setSessionExpired(false);
    return res;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await authService.register(payload);
    if (!res.data?.requiresEmailVerification && res.data?.user) {
      setUser(res.data.user);
      setSessionExpired(false);
    }
    return res;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setSessionExpired(false);
    }
  }, []);

  const clearSessionExpired = useCallback(() => setSessionExpired(false), []);

  const syncUser = useCallback((nextUser) => {
    if (nextUser) {
      setUser(nextUser);
    }
  }, []);

  const hasPermission = useCallback(
    (permission) => {
      if (!user) return false;
      if (user.role === 'super_admin') return true;
      const perms = Array.isArray(user.permissions) ? user.permissions : [];
      return perms.includes('*') || perms.includes(permission);
    },
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: ADMIN_ROLES.has(user?.role),
      isTrainer: user?.role === 'trainer',
      isSuperAdmin: user?.role === 'super_admin',
      userRole: user?.role || null,
      hasPermission,
      loading,
      sessionExpired,
      clearSessionExpired,
      login,
      register,
      logout,
      refreshUser,
      syncUser,
    }),
    [user, hasPermission, loading, sessionExpired, clearSessionExpired, login, register, logout, refreshUser, syncUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
