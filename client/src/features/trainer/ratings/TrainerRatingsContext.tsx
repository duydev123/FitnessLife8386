import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { ptApi } from '../services/ptApi';
import type { PtRatingsStatsResponse } from '../types';
import {
  TrainerRatingsContext,
  type ReviewSortOption,
  type TrainerRatingsContextValue,
} from './trainerRatingsContextInstance';

export function TrainerRatingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const branchId = user?.branchId;

  const [month, setMonth] = useState<number>(() => new Date().getMonth() + 1);
  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [starsFilter, setStarsFilterState] = useState<number | 'all'>('all');
  const [sort, setSortState] = useState<ReviewSortOption>('newest');
  const [page, setPageState] = useState<number>(1);
  const pageSize = 5;
  const [reloadTick, setReloadTick] = useState<number>(0);

  const [data, setData] = useState<PtRatingsStatsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    ptApi
      .getStats({
        branchId,
        month,
        year,
        stars: starsFilter === 'all' ? undefined : starsFilter,
        sort,
        page,
        pageSize,
      })
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu đánh giá & thống kê.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [branchId, month, year, starsFilter, sort, page, pageSize, reloadTick]);

  const refresh = useCallback(() => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  const goToPrevMonth = useCallback(() => {
    setLoading(true);
    setPageState(1);
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  }, [month]);

  const goToNextMonth = useCallback(() => {
    setLoading(true);
    setPageState(1);
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  }, [month]);

  const setStarsFilter = useCallback((v: number | 'all') => {
    setLoading(true);
    setStarsFilterState(v);
    setPageState(1);
  }, []);

  const setSort = useCallback((v: ReviewSortOption) => {
    setLoading(true);
    setSortState(v);
    setPageState(1);
  }, []);

  const setPage = useCallback((p: number) => {
    setLoading(true);
    setPageState(p);
  }, []);

  const value = useMemo<TrainerRatingsContextValue>(
    () => ({
      data,
      loading,
      error,
      month,
      year,
      goToPrevMonth,
      goToNextMonth,
      starsFilter,
      setStarsFilter,
      sort,
      setSort,
      page,
      pageSize,
      setPage,
      refresh,
    }),
    [
      data,
      loading,
      error,
      month,
      year,
      goToPrevMonth,
      goToNextMonth,
      starsFilter,
      setStarsFilter,
      sort,
      setSort,
      page,
      pageSize,
      setPage,
      refresh,
    ],
  );

  return (
    <TrainerRatingsContext.Provider value={value}>
      {children}
    </TrainerRatingsContext.Provider>
  );
}
