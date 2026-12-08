export const FEATURE_MODULES = [
  'auth',
  'dashboard',
  'members',
  'checkin',
  'pos',
  'pt',
  'inventory',
  'branches',
  'reports',
  'kiosk',
] as const;

export type FeatureModule = (typeof FEATURE_MODULES)[number];

