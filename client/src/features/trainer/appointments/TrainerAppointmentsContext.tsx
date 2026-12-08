import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { ptApi } from '../services/ptApi';
import type { PtAppointmentItem, PtAppointmentsResponse } from '../types';
import {
  TrainerAppointmentsContext,
  type AppointmentsViewMode,
  type TrainerAppointmentsContextValue,
} from './trainerAppointmentsContextInstance';

function getMondayOfWeek(d: Date): Date {
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + diff);
}

function toIsoDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function TrainerAppointmentsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const branchId = user?.branchId;

  const [weekStart, setWeekStart] = useState<Date>(() => getMondayOfWeek(new Date()));
  const [statusFilter, setStatusFilterState] = useState<string>('all');
  const [viewMode, setViewMode] = useState<AppointmentsViewMode>('week');
  const [reloadTick, setReloadTick] = useState<number>(0);

  const [data, setData] = useState<PtAppointmentsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedAppointment, setSelectedAppointment] = useState<PtAppointmentItem | null>(null);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const fromIso = useMemo(() => toIsoDate(weekStart), [weekStart]);
  const toIso = useMemo(() => {
    const sun = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6);
    return toIsoDate(sun);
  }, [weekStart]);

  useEffect(() => {
    let cancelled = false;
    ptApi
      .listAppointments({ branchId, from: fromIso, to: toIso, status: statusFilter })
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không thể tải lịch dạy cá nhân.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [branchId, fromIso, toIso, statusFilter, reloadTick]);

  const refresh = useCallback(() => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  const goToPrevWeek = useCallback(() => {
    setLoading(true);
    setWeekStart((prev) => new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() - 7));
  }, []);

  const goToNextWeek = useCallback(() => {
    setLoading(true);
    setWeekStart((prev) => new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + 7));
  }, []);

  const goToToday = useCallback(() => {
    setLoading(true);
    setWeekStart(getMondayOfWeek(new Date()));
  }, []);

  const setStatusFilter = useCallback((v: string) => {
    setLoading(true);
    setStatusFilterState(v);
  }, []);

  const clearActionError = useCallback(() => setActionError(null), []);

  const updateStatus = useCallback(
    async (appointmentId: string, nextStatus: 'Đã hoàn thành' | 'Hủy'): Promise<boolean> => {
      setActionLoading(true);
      setActionError(null);
      try {
        await ptApi.updateAppointmentStatus(appointmentId, nextStatus);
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
        await ptApi.rescheduleAppointment(appointmentId, { sessionDate, startTime, endTime });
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

  const value = useMemo<TrainerAppointmentsContextValue>(
    () => ({
      data,
      loading,
      error,
      weekStart,
      goToPrevWeek,
      goToNextWeek,
      goToToday,
      statusFilter,
      setStatusFilter,
      viewMode,
      setViewMode,
      selectedAppointment,
      setSelectedAppointment,
      actionLoading,
      actionError,
      clearActionError,
      updateStatus,
      reschedule,
      refresh,
    }),
    [
      data,
      loading,
      error,
      weekStart,
      goToPrevWeek,
      goToNextWeek,
      goToToday,
      statusFilter,
      setStatusFilter,
      viewMode,
      selectedAppointment,
      actionLoading,
      actionError,
      clearActionError,
      updateStatus,
      reschedule,
      refresh,
    ],
  );

  return (
    <TrainerAppointmentsContext.Provider value={value}>
      {children}
    </TrainerAppointmentsContext.Provider>
  );
}
