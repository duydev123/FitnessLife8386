import { ROLES, type UserRole } from '../types/auth.types';

export const ROLE_LABELS: Record<UserRole, string> = {
  [ROLES.MEMBER]: 'Hội viên',
  [ROLES.FRONT_DESK]: 'Lễ tân / NVBH',
  [ROLES.PERSONAL_TRAINER]: 'Huấn luyện viên',
  [ROLES.BRANCH_MANAGER]: 'Quản lý chi nhánh',
  [ROLES.HEADQUARTERS]: 'Ban giám đốc (HQ)',
  [ROLES.KIOSK]: 'Thiết bị Kiosk',
};

export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  [ROLES.MEMBER]: '/member',
  [ROLES.FRONT_DESK]: '/front-desk',
  [ROLES.PERSONAL_TRAINER]: '/trainer',
  [ROLES.BRANCH_MANAGER]: '/branch-manager',
  [ROLES.HEADQUARTERS]: '/hq',
  [ROLES.KIOSK]: '/kiosk',
};

