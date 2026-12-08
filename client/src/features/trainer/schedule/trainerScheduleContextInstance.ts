import { createContext, useContext } from 'react';
import type { PtScheduleItem, PtSchedulesResponse, ScheduleStatus } from '../types';

export type ScheduleViewMode = 'week' | 'list';

export interface TrainerScheduleContextValue {
  data: PtSchedulesResponse | null;
  loading: boolean;
  error: string | null;

  viewMode: ScheduleViewMode;
  setViewMode: (mode: ScheduleViewMode) => void;

  createModalOpen: boolean;
  setCreateModalOpen: (open: boolean) => void;
  selectedShift: PtScheduleItem | null;
  setSelectedShift: (shift: PtScheduleItem | null) => void;

  actionLoading: boolean;
  actionError: string | null;
  clearActionError: () => void;

  createShift: (dayOfWeek: number, startTime: string, endTime: string) => Promise<boolean>;
  updateShiftTime: (
    scheduleId: string,
    dayOfWeek: number,
    startTime: string,
    endTime: string,
  ) => Promise<boolean>;
  toggleShiftStatus: (scheduleId: string, nextStatus: ScheduleStatus) => Promise<boolean>;
  deleteShift: (scheduleId: string) => Promise<boolean>;
  refresh: () => void;
}

export const TrainerScheduleContext = createContext<TrainerScheduleContextValue | null>(null);

export function useTrainerSchedule(): TrainerScheduleContextValue {
  const ctx = useContext(TrainerScheduleContext);
  if (!ctx) {
    throw new Error('useTrainerSchedule must be used within TrainerScheduleProvider');
  }
  return ctx;
}
