export const ROLES = {
  MEMBER: 'member',
  FRONT_DESK: 'front_desk',
  PERSONAL_TRAINER: 'personal_trainer',
  BRANCH_MANAGER: 'branch_manager',
  HEADQUARTERS: 'headquarters',
  KIOSK: 'kiosk',
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export const ALL_ROLES: readonly UserRole[] = Object.values(ROLES);

export const BRANCH_SCOPED_ROLES: readonly UserRole[] = [
  ROLES.FRONT_DESK,
  ROLES.PERSONAL_TRAINER,
  ROLES.BRANCH_MANAGER,
  ROLES.KIOSK,
];

