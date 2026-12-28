import * as React from 'react';
import { authApi, type LoginPayload } from '@/features/auth/api/auth.api';
import { registerUnauthorizedHandler, setAccessToken } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';
import type { AuthUser } from '@/types/auth';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [isInitializing, setIsInitializing] = React.useState(true);

  React.useEffect(() => {
    registerUnauthorizedHandler(() => {
      setUser(null);
      queryClient.clear();
    });

    let active = true;
    const bootstrapSession = async () => {
      try {
        const session = await authApi.refresh();
        if (!active) return;
        setAccessToken(session.accessToken);
        setUser(session.user);
      } catch {
        if (!active) return;
        setAccessToken(null);
        setUser(null);
      } finally {
        if (active) setIsInitializing(false);
      }
    };

    void bootstrapSession();
    return () => {
      active = false;
    };
  }, []);

  const login = React.useCallback(async (payload: LoginPayload) => {
    const session = await authApi.login(payload);
    setAccessToken(session.accessToken);
    setUser(session.user);
    return session.user;
  }, []);

  const logout = React.useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setAccessToken(null);
      setUser(null);
      queryClient.clear();
    }
  }, []);

  const logoutAll = React.useCallback(async () => {
    try {
      await authApi.logoutAll();
    } finally {
      setAccessToken(null);
      setUser(null);
      queryClient.clear();
    }
  }, []);

  const refreshUser = React.useCallback(async () => {
    const me = await authApi.me();
    setUser(me);
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isInitializing,
      login,
      logout,
      logoutAll,
      refreshUser,
    }),
    [user, isInitializing, login, logout, logoutAll, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
