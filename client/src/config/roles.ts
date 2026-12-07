import { ROLES, type UserRole } from '../types/auth.types';

export const ROLE_LABELS: Record<UserRole, string> = {
  [ROLES.MEMBER]: 'Member',
  [ROLES.FRONT_DESK]: 'Front Desk / Sales',
  [ROLES.PERSONAL_TRAINER]: 'Personal Trainer',
  [ROLES.BRANCH_MANAGER]: 'Branch Manager',
  [ROLES.HEADQUARTERS]: 'Headquarters',
  [ROLES.KIOSK]: 'Kiosk Terminal',
};

export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  [ROLES.MEMBER]: '/member',
  [ROLES.FRONT_DESK]: '/front-desk',
  [ROLES.PERSONAL_TRAINER]: '/trainer',
  [ROLES.BRANCH_MANAGER]: '/branch-manager',
  [ROLES.HEADQUARTERS]: '/hq',
  [ROLES.KIOSK]: '/kiosk',
};

