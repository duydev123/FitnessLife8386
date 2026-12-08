import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { frontDeskApi } from '../services/frontDeskApi';
import type { PtBranchBoardResponse } from '../types';
import {
  FrontDeskPtContext,
  type FrontDeskPtContextValue,
  type PtBoardAppointment,
  type PtBoardViewMode,
} from './frontDeskPtContextInstance';

function toIsoDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
}

function getWeekBounds(iso: string): { from: string; to: string } {
  const d = parseIsoDate(iso);
  const day = d.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diffToMon);
  const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
  return { from: toIsoDate(mon), to: toIsoDate(sun) };
}

export function FrontDeskPtProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const branchId = user?.branchId;

  const [selectedDate, setSelectedDateState] = useState<string>(() => toIsoDate(new Date()));
  const [trainerFilter, setTrainerFilterState] = useState<string>('all');
  const [statusFilter, setStatusFilterState] = useState<string>('all');
  const [search, setSearchState] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [viewMode, setViewModeState] = useState<PtBoardViewMode>('day');
  const [reloadTick, setReloadTick] = useState(0);

  const [data, setData] = useState<PtBranchBoardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedAppointment, setSelectedAppointment] = useState<PtBoardAppointment | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 280);
    return () => window.clearTimeout(timer);
  }, [search]);

  const { from, to } = useMemo(() => {
    if (viewMode === 'day') return { from: selectedDate, to: selectedDate };
    return getWeekBounds(selectedDate);
  }, [selectedDate, viewMode]);

  useEffect(() => {
    let cancelled = false;
    frontDeskApi
      .getPtBranchBoard({
        branchId,
        from,
        to,
        staffId: trainerFilter,
        status: statusFilter,
        search: debouncedSearch,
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
          setError(err instanceof Error ? err.message : 'Không thể tải lịch hẹn PT tại chi nhánh.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [branchId, from, to, trainerFilter, statusFilter, debouncedSearch, reloadTick]);

  const refresh = useCallback(() => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  const setSelectedDate = useCallback((iso: string) => {
    setLoading(true);
    setSelectedDateState(iso);
  }, []);

  const goToPrev = useCallback(() => {
    setLoading(true);
    setSelectedDateState((prev) => {
      const d = parseIsoDate(prev);
      const step = viewMode === 'day' ? -1 : -7;
      return toIsoDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + step));
    });
  }, [viewMode]);

  const goToNext = useCallback(() => {
    setLoading(true);
    setSelectedDateState((prev) => {
      const d = parseIsoDate(prev);
      const step = viewMode === 'day' ? 1 : 7;
      return toIsoDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + step));
    });
  }, [viewMode]);

  const goToToday = useCallback(() => {
    setLoading(true);
    setSelectedDateState(toIsoDate(new Date()));
  }, []);

  const setTrainerFilter = useCallback((v: string) => {
    setLoading(true);
    setTrainerFilterState(v);
  }, []);

  const setStatusFilter = useCallback((v: string) => {
    setLoading(true);
    setStatusFilterState(v);
  }, []);

  const setSearch = useCallback((v: string) => {
    setLoading(true);
    setSearchState(v);
  }, []);

  const setViewMode = useCallback((m: PtBoardViewMode) => {
    setLoading(true);
    setViewModeState(m);
  }, []);

  const clearActionError = useCallback(() => setActionError(null), []);

  const bookAppointment = useCallback(
    async (payload: {
      memberId: string;
      staffId: string;
      sessionDate: string;
      startTime: string;
      endTime: string;
    }): Promise<boolean> => {
      setActionLoading(true);
      setActionError(null);
      try {
        await frontDeskApi.bookPtAppointment({ branchId, ...payload });
        refresh();
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể đặt lịch hẹn PT.');
        return false;
      } finally {
        setActionLoading(false);
      }
    },
    [branchId, refresh],
  );

  const updateStatus = useCallback(
    async (appointmentId: string, status: 'Đã hoàn thành' | 'Hủy'): Promise<boolean> => {
      setActionLoading(true);
      setActionError(null);
      try {
        await frontDeskApi.updatePtAppointmentStatus(appointmentId, status);
        setSelectedAppointment(null);
        refresh();
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái lịch hẹn.');
        return false;
      } finally {
        setActionLoading(false);
      }
    },
    [refresh],
  );

  const reschedule = useCallback(
    async (
      appointmentId: string,
      sessionDate: string,
      startTime: string,
      endTime: string,
    ): Promise<boolean> => {
      setActionLoading(true);
      setActionError(null);
      try {
        await frontDeskApi.reschedulePtAppointment(appointmentId, {
          sessionDate,
          startTime,
          endTime,
        });
        setSelectedAppointment(null);
        refresh();
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể dời lịch hẹn.');
        return false;
      } finally {
        setActionLoading(false);
      }
    },
    [refresh],
  );

  const value = useMemo<FrontDeskPtContextValue>(
    () => ({
      data,
      loading,
      error,
      selectedDate,
      setSelectedDate,
      goToPrev,
      goToNext,
      goToToday,
      trainerFilter,
      setTrainerFilter,
      statusFilter,
      setStatusFilter,
      search,
      setSearch,
      viewMode,
      setViewMode,
      selectedAppointment,
      setSelectedAppointment,
      actionLoading,
      actionError,
      clearActionError,
      bookAppointment,
      updateStatus,
      reschedule,
      refresh,
    }),
    [
      data,
      loading,
      error,
      selectedDate,
      setSelectedDate,
      goToPrev,
      goToNext,
      goToToday,
      trainerFilter,
      setTrainerFilter,
      statusFilter,
      setStatusFilter,
      search,
      setSearch,
      viewMode,
      setViewMode,
      selectedAppointment,
      actionLoading,
      actionError,
      clearActionError,
      bookAppointment,
      updateStatus,
      reschedule,
      refresh,
    ],
  );

  return (
    <FrontDeskPtContext.Provider value={value}>{children}</FrontDeskPtContext.Provider>
  );
}
