import { createContext, useContext } from 'react';
import type {
  BranchOverviewData,
  CheckinStatusFilter,
  OverviewPeriod,
  TodayCheckinsPage,
} from '../types';

export interface CustomDateRange {
  from: string;
  to: string;
}

export interface BranchOverviewContextValue {
  period: OverviewPeriod;
  customRange: CustomDateRange;
  setPeriod: (period: OverviewPeriod) => void;
  setCustomRange: (range: CustomDateRange) => void;

  overview: BranchOverviewData | null;
  overviewLoading: boolean;
  overviewError: string | null;

  checkins: TodayCheckinsPage | null;
  checkinsLoading: boolean;
  checkinsError: string | null;

  search: string;
  statusFilter: CheckinStatusFilter;
  page: number;
  pageSize: number;
  setSearch: (value: string) => void;
  setStatusFilter: (status: CheckinStatusFilter) => void;
  setPage: (page: number) => void;

  refreshOverview: () => void;
  refreshCheckins: () => void;
  refreshAll: () => void;
}

export const BranchOverviewContext = createContext<BranchOverviewContextValue | null>(null);

export function useBranchOverview(): BranchOverviewContextValue {
  const ctx = useContext(BranchOverviewContext);
  if (!ctx) {
    throw new Error('useBranchOverview must be used within BranchOverviewProvider');
  }
  return ctx;
}
