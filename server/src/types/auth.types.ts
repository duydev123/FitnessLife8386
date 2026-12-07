import type { UserRole } from './roles.js';

export interface AuthUser {
  userId: string;
  role: UserRole;
  branchId?: string | undefined;
  displayName?: string | undefined;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

