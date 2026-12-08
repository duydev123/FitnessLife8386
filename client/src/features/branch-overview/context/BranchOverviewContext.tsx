import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { branchOverviewApi } from '../services/branchOverviewApi';
import type {
  BranchOverviewData,
  CheckinStatusFilter,
  OverviewPeriod,
  TodayCheckinsPage,
} from '../types';
import {
  BranchOverviewContext,
  type BranchOverviewContextValue,
  type CustomDateRange,
} from './branchOverviewContextInstance';

function getDefaultCustomRange(): CustomDateRange {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return {
    from: `${yyyy}-${mm}-01`,
    to: `${yyyy}-${mm}-${dd}`,
  };
}

export function BranchOverviewProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const branchId = user?.branchId;

  const [period, setPeriodState] = useState<OverviewPeriod>('this_month');
  const [customRange, setCustomRangeState] = useState<CustomDateRange>(getDefaultCustomRange);

  const [overview, setOverview] = useState<BranchOverviewData | null>(null);
  const [overviewLoading, setOverviewLoading] = useState<boolean>(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [overviewReloadTick, setOverviewReloadTick] = useState<number>(0);

  const [checkins, setCheckins] = useState<TodayCheckinsPage | null>(null);
  const [checkinsLoading, setCheckinsLoading] = useState<boolean>(true);
  const [checkinsError, setCheckinsError] = useState<string | null>(null);
  const [checkinsReloadTick, setCheckinsReloadTick] = useState<number>(0);

  const [search, setSearchState] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [statusFilter, setStatusFilterState] = useState<CheckinStatusFilter>('all');
  const [page, setPageState] = useState<number>(1);
  const pageSize = 5;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (
      period === 'custom' &&
      (!customRange.from || !customRange.to || customRange.from > customRange.to)
    ) {
      return;
    }

    let cancelled = false;

    branchOverviewApi
      .getOverview({
        branchId,
        period,
        from: customRange.from,
        to: customRange.to,
      })
      .then((data) => {
        if (!cancelled) {
          setOverview(data);
          setOverviewError(null);
          setOverviewLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setOverviewError(
            err instanceof Error ? err.message : 'Không thể tải dữ liệu tổng quan chi nhánh.',
          );
          setOverviewLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [branchId, period, customRange.from, customRange.to, overviewReloadTick]);

  useEffect(() => {
    let cancelled = false;

    branchOverviewApi
      .getTodayCheckins({
        branchId,
        search: debouncedSearch,
        status: statusFilter,
        page,
        pageSize,
      })
      .then((data) => {
        if (!cancelled) {
          setCheckins(data);
          setCheckinsError(null);
          setCheckinsLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setCheckinsError(
            err instanceof Error ? err.message : 'Không thể tải danh sách hội viên check-in hôm nay.',
          );
          setCheckinsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [branchId, debouncedSearch, statusFilter, page, pageSize, checkinsReloadTick]);

  const setPeriod = useCallback((next: OverviewPeriod) => {
    setOverviewLoading(true);
    setPeriodState(next);
  }, []);

  const setCustomRange = useCallback((next: CustomDateRange) => {
    setOverviewLoading(true);
    setCustomRangeState(next);
  }, []);

  const setSearch = useCallback((value: string) => {
    setCheckinsLoading(true);
    setSearchState(value);
    setPageState(1);
  }, []);

  const setStatusFilter = useCallback((next: CheckinStatusFilter) => {
    setCheckinsLoading(true);
    setStatusFilterState(next);
    setPageState(1);
  }, []);

  const setPage = useCallback((nextPage: number) => {
    setCheckinsLoading(true);
    setPageState(nextPage);
  }, []);

  const refreshOverview = useCallback(() => {
    setOverviewLoading(true);
    setOverviewReloadTick((t) => t + 1);
  }, []);

  const refreshCheckins = useCallback(() => {
    setCheckinsLoading(true);
    setCheckinsReloadTick((t) => t + 1);
  }, []);

  const refreshAll = useCallback(() => {
    refreshOverview();
    refreshCheckins();
  }, [refreshOverview, refreshCheckins]);

  const value = useMemo<BranchOverviewContextValue>(
    () => ({
      period,
      customRange,
      setPeriod,
      setCustomRange,
      overview,
      overviewLoading,
      overviewError,
      checkins,
      checkinsLoading,
      checkinsError,
      search,
      statusFilter,
      page,
      pageSize,
      setSearch,
      setStatusFilter,
      setPage,
      refreshOverview,
      refreshCheckins,
      refreshAll,
    }),
    [
      period,
      customRange,
      setPeriod,
      setCustomRange,
      overview,
      overviewLoading,
      overviewError,
      checkins,
      checkinsLoading,
      checkinsError,
      search,
      statusFilter,
      page,
      pageSize,
      setSearch,
      setStatusFilter,
      setPage,
      refreshOverview,
      refreshCheckins,
      refreshAll,
    ],
  );

  return (
    <BranchOverviewContext.Provider value={value}>
      {children}
    </BranchOverviewContext.Provider>
  );
}
