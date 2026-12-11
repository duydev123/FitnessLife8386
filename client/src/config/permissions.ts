import { ROLES, type UserRole } from '../types/auth.types';

export type Permission =
  | 'member:dashboard'
  | 'member:plans'
  | 'member:pt_booking'
  | 'member:history'
  | 'front_desk:overview'
  | 'front_desk:members'
  | 'front_desk:pos'
  | 'front_desk:checkin'
  | 'trainer:dashboard'
  | 'trainer:schedule'
  | 'trainer:sessions'
  | 'branch:kpi'
  | 'branch:staff'
  | 'branch:inventory'
  | 'branch:invoices'
  | 'hq:overview'
  | 'hq:catalog'
  | 'hq:operations'
  | 'hq:hr'
  | 'hq:payroll'
  | 'kiosk:checkin';

const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  [ROLES.MEMBER]: ['member:dashboard', 'member:plans', 'member:pt_booking', 'member:history'],
  [ROLES.FRONT_DESK]: [
    'front_desk:overview',
    'front_desk:members',
    'front_desk:pos',
    'front_desk:checkin',
  ],
  [ROLES.PERSONAL_TRAINER]: ['trainer:dashboard', 'trainer:schedule', 'trainer:sessions'],
  [ROLES.BRANCH_MANAGER]: ['branch:kpi', 'branch:staff', 'branch:inventory', 'branch:invoices'],
  [ROLES.HEADQUARTERS]: ['hq:overview', 'hq:catalog', 'hq:operations', 'hq:hr', 'hq:payroll'],
  [ROLES.KIOSK]: ['kiosk:checkin'],
};

export function hasPermission(role: UserRole | undefined, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

