import { useMemo, useState, type ReactNode } from 'react';
import { authStorage } from '../services/authStorage';
import type { AuthSession, UserRole } from '../types/auth.types';
import { AuthContext, type AuthContextValue } from './authContextInstance';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<AuthSession | null>(() => authStorage.getSession());

  const setSession = (next: AuthSession) => {
    authStorage.setSession(next);
    setSessionState(next);
  };

  const signInDemo = (role: UserRole, branchId = 'CN01') => {
    const demoSession: AuthSession = {
      accessToken: 'demo-scaffold-token',
      user: {
        userId: `DEMO_${role.toUpperCase()}`,
        role,
        branchId: role === 'headquarters' || role === 'member' ? undefined : branchId,
        branchName:
          role === 'headquarters'
            ? 'All Branches'
            : role === 'member'
              ? undefined
              : `Branch ${branchId}`,
        displayName: `Preview (${role})`,
      },
    };
    setSession(demoSession);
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
