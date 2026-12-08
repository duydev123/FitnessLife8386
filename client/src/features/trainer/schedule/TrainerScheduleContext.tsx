import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { ptApi } from '../services/ptApi';
import type { PtScheduleItem, PtSchedulesResponse, ScheduleStatus } from '../types';
import {
  TrainerScheduleContext,
  type ScheduleViewMode,
  type TrainerScheduleContextValue,
} from './trainerScheduleContextInstance';

export function TrainerScheduleProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const branchId = user?.branchId;

  const [data, setData] = useState<PtSchedulesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [viewMode, setViewMode] = useState<ScheduleViewMode>('week');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedShift, setSelectedShift] = useState<PtScheduleItem | null>(null);

  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    ptApi
      .listSchedules(branchId)
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không thể tải lịch ca làm việc.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [branchId, reloadTick]);

  const refresh = useCallback(() => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  const clearActionError = useCallback(() => setActionError(null), []);

  const createShift = useCallback(
    async (dayOfWeek: number, startTime: string, endTime: string): Promise<boolean> => {
      setActionLoading(true);
      setActionError(null);
      try {
        await ptApi.createSchedule({ branchId, dayOfWeek, startTime, endTime });
        setCreateModalOpen(false);
        refresh();
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể thêm ca làm việc.');
        return false;
      } finally {
        setActionLoading(false);
      }
    },
    [branchId, refresh],
  );

  const updateShiftTime = useCallback(
    async (
      scheduleId: string,
      dayOfWeek: number,
      startTime: string,
      endTime: string,
    ): Promise<boolean> => {
      setActionLoading(true);
      setActionError(null);
      try {
        await ptApi.updateScheduleTime(scheduleId, { dayOfWeek, startTime, endTime });
        setSelectedShift(null);
        refresh();
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể cập nhật giờ ca làm việc.');
        return false;
      } finally {
        setActionLoading(false);
      }
    },
    [refresh],
  );

  const toggleShiftStatus = useCallback(
    async (scheduleId: string, nextStatus: ScheduleStatus): Promise<boolean> => {
      setActionLoading(true);
      setActionError(null);
      try {
        await ptApi.updateScheduleStatus(scheduleId, nextStatus);
        setSelectedShift(null);
        refresh();
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái ca.');
        return false;
      } finally {
        setActionLoading(false);
      }
    },
    [refresh],
  );

  const deleteShift = useCallback(
    async (scheduleId: string): Promise<boolean> => {
      setActionLoading(true);
      setActionError(null);
      try {
        await ptApi.deleteSchedule(scheduleId);
        setSelectedShift(null);
        refresh();
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể xóa ca làm việc.');
        return false;
      } finally {
        setActionLoading(false);
      }
    },
    [refresh],
  );

  const value = useMemo<TrainerScheduleContextValue>(
    () => ({
      data,
      loading,
      error,
      viewMode,
      setViewMode,
      createModalOpen,
      setCreateModalOpen,
      selectedShift,
      setSelectedShift,
      actionLoading,
      actionError,
      clearActionError,
      createShift,
      updateShiftTime,
      toggleShiftStatus,
      deleteShift,
      refresh,
    }),
    [
      data,
      loading,
      error,
      viewMode,
      createModalOpen,
      selectedShift,
      actionLoading,
      actionError,
      clearActionError,
      createShift,
      updateShiftTime,
      toggleShiftStatus,
      deleteShift,
      refresh,
    ],
  );

  return (
    <TrainerScheduleContext.Provider value={value}>
      {children}
    </TrainerScheduleContext.Provider>
  );
}
