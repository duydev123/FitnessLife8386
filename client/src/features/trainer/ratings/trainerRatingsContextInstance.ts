import { createContext, useContext } from 'react';
import type { PtRatingsStatsResponse } from '../types';

export type ReviewSortOption = 'newest' | 'oldest' | 'highest' | 'lowest';

export interface TrainerRatingsContextValue {
  data: PtRatingsStatsResponse | null;
  loading: boolean;
  error: string | null;

  month: number;
  year: number;
  goToPrevMonth: () => void;
  goToNextMonth: () => void;

  starsFilter: number | 'all';
  setStarsFilter: (v: number | 'all') => void;
  sort: ReviewSortOption;
  setSort: (v: ReviewSortOption) => void;
  page: number;
  pageSize: number;
  setPage: (p: number) => void;

  refresh: () => void;
}

export const TrainerRatingsContext = createContext<TrainerRatingsContextValue | null>(null);

export function useTrainerRatings(): TrainerRatingsContextValue {
  const ctx = useContext(TrainerRatingsContext);
  if (!ctx) {
    throw new Error('useTrainerRatings must be used within TrainerRatingsProvider');
  }
  return ctx;
}
