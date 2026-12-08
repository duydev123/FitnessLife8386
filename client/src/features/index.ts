export const FEATURE_MODULES = [
  'auth',
  'dashboard',
  'members',
  'checkin',
  'pos',
  'pt',
  'inventory',
  'branches',
  'branch-overview',
  'reports',
  'kiosk',
] as const;

export type FeatureModule = (typeof FEATURE_MODULES)[number];
export { BranchInventoryPage } from './branch-inventory/BranchInventoryPage';
export { BranchInvoicesPage } from './branch-invoices/BranchInvoicesPage';
export { BranchOperationsPage } from './branch-operations/BranchOperationsPage';
export { BranchOverviewPage } from './branch-overview/BranchOverviewPage';
export { TrainerAppointmentsPage } from './trainer/appointments/TrainerAppointmentsPage';
export { TrainerRatingsPage } from './trainer/ratings/TrainerRatingsPage';
export { TrainerSchedulePage } from './trainer/schedule/TrainerSchedulePage';

