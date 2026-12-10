export const FEATURE_MODULES = [
  'auth',
  'members',
  'checkin',
  'pos',
  'pt',
  'inventory',
  'branches',
  'reports',
  'hq',
  'kiosk',
] as const;

export type FeatureModule = (typeof FEATURE_MODULES)[number];
export { FrontDeskMembersPage } from './front-desk/members/FrontDeskMembersPage';
export { FrontDeskPosPage } from './front-desk/pos/FrontDeskPosPage';
export { FrontDeskPtPage } from './front-desk/pt-appointments/FrontDeskPtPage';
export { TrainerAppointmentsPage } from './trainer/appointments/TrainerAppointmentsPage';
export { TrainerRatingsPage } from './trainer/ratings/TrainerRatingsPage';
export { TrainerSchedulePage } from './trainer/schedule/TrainerSchedulePage';
