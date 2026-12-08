import { ROLES, type AuthSession, type UserRole } from '../types/auth.types';

const STORAGE_KEY = 'fitnesslife.auth.session';
const VALID_ROLES = new Set<string>(Object.values(ROLES));
export const AUTH_UNAUTHORIZED_EVENT = 'fitnesslife:unauthorized';

function isValidSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  if (typeof record.accessToken !== 'string' || !record.accessToken) return false;
  if (typeof record.user !== 'object' || record.user === null) return false;

  const user = record.user as Record<string, unknown>;
  return (
    typeof user.userId === 'string' &&
    typeof user.displayName === 'string' &&
    typeof user.role === 'string' &&
    VALID_ROLES.has(user.role as UserRole)
  );
}

export const authStorage = {
  getSession(): AuthSession | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      if (!isValidSession(parsed)) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return parsed;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
  },

  setSession(session: AuthSession): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  },

  clearSession(): void {
    localStorage.removeItem(STORAGE_KEY);
  },
};
