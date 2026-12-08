import { createContext } from 'react';
import type { AuthSession, AuthUser, UserRole } from '../types/auth.types';

export interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  signInDemo: (role: UserRole, branchId?: string) => Promise<void>;
  setSession: (session: AuthSession) => void;
  signOut: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

