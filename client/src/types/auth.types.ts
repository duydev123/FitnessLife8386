export const ROLES = {
  MEMBER: 'member',
  FRONT_DESK: 'front_desk',
  PERSONAL_TRAINER: 'personal_trainer',
  BRANCH_MANAGER: 'branch_manager',
  HEADQUARTERS: 'headquarters',
  KIOSK: 'kiosk',
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export interface AuthUser {
  userId: string;
  role: UserRole;
  branchId?: string;
  branchName?: string;
  displayName: string;
}

export interface AuthSession {
  accessToken: string;
  user: AuthUser;
}

