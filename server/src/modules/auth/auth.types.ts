import type { UserRole } from '../../types/roles.js';

export interface LoginInput {
  identifier: string;
  password: string;
  role: UserRole;
  branchId?: string | undefined;
}

export interface AuthSessionDto {
  accessToken: string;
  user: {
    userId: string;
    role: UserRole;
    branchId?: string | undefined;
    branchName?: string | undefined;
    displayName: string;
  };
}

