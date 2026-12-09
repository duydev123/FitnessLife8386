import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AUTH_UNAUTHORIZED_EVENT, authStorage } from '../services/authStorage';
import { apiClient } from '../services/apiClient';
import type { AuthSession, UserRole } from '../types/auth.types';
import { AuthContext, type AuthContextValue } from './authContextInstance';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<AuthSession | null>(() => authStorage.getSession());

  useEffect(() => {
    const handleUnauthorized = () => setSessionState(null);
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  const setSession = (next: AuthSession) => {
    authStorage.setSession(next);
    setSessionState(next);
  };

  const signInDemo = async (role: UserRole, branchId = 'CN01') => {
    const response = await apiClient.post<AuthSession>('/auth/login', {
      identifier: 'demo',
      password: 'demo',
      role,
      branchId,
    });
    setSession(response.data);
  };

  const signOut = () => {
    authStorage.clearSession();
    setSessionState(null);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: Boolean(session?.user),
      signInDemo,
      setSession,
      signOut,
    }),
    [session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
