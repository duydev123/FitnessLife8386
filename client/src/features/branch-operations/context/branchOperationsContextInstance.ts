import { createContext, useContext } from 'react';
import type {
  BranchOperationsSummary,
  BranchServiceItem,
  BranchServiceStatus,
  MemberCareListResponse,
  MemberCareRow,
  TrainerPerformanceRow,
  TrainerWorkHistoryItem,
} from '../types';

export type OperationsMainTab = 'member_care' | 'services' | 'trainers';
export type MemberCareSubTab = 'expiring' | 'inactive';

export interface BranchOperationsContextValue {
  mainTab: OperationsMainTab;
  setMainTab: (tab: OperationsMainTab) => void;
  careSubTab: MemberCareSubTab;
  setCareSubTab: (sub: MemberCareSubTab) => void;

  summary: BranchOperationsSummary | null;
  summaryLoading: boolean;
  summaryError: string | null;

  members: MemberCareListResponse | null;
  membersLoading: boolean;
  membersError: string | null;
  search: string;
  expiringDays: number;
  inactiveDays: number;
  page: number;
  pageSize: number;
  setSearch: (v: string) => void;
  setExpiringDays: (days: number) => void;
  setInactiveDays: (days: number) => void;
  setPage: (p: number) => void;
  resetMemberFilters: () => void;

  services: BranchServiceItem[];
  servicesLoading: boolean;
  servicesError: string | null;
  togglingPackageId: string | null;
  toggleServiceStatus: (packageId: string, nextStatus: BranchServiceStatus) => Promise<void>;

  trainers: TrainerPerformanceRow[];
  trainersLoading: boolean;
  trainersError: string | null;
  trainerMonth: number;
  trainerYear: number;
  goToPrevTrainerMonth: () => void;
  goToNextTrainerMonth: () => void;

  selectedTrainer: TrainerPerformanceRow | null;
  trainerHistory: TrainerWorkHistoryItem[];
  trainerHistoryLoading: boolean;
  openTrainerHistory: (trainer: TrainerPerformanceRow) => void;
  closeTrainerHistory: () => void;

  selectedMember: MemberCareRow | null;
  setSelectedMember: (row: MemberCareRow | null) => void;
  refreshAll: () => void;
}

export const BranchOperationsContext = createContext<BranchOperationsContextValue | null>(null);

export function useBranchOperations(): BranchOperationsContextValue {
  const ctx = useContext(BranchOperationsContext);
  if (!ctx) {
    throw new Error('useBranchOperations must be used within BranchOperationsProvider');
  }
  return ctx;
}
