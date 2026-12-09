import { createContext, useContext } from 'react';
import type { PtAppointmentItem, PtAppointmentsResponse } from '../types';

export type AppointmentsViewMode = 'week' | 'list';

export interface TrainerAppointmentsContextValue {
  data: PtAppointmentsResponse | null;
  loading: boolean;
  error: string | null;

  weekStart: Date;
  goToPrevWeek: () => void;
  goToNextWeek: () => void;
  goToToday: () => void;

  statusFilter: string;
  setStatusFilter: (v: string) => void;
  viewMode: AppointmentsViewMode;
  setViewMode: (m: AppointmentsViewMode) => void;

  selectedAppointment: PtAppointmentItem | null;
  setSelectedAppointment: (a: PtAppointmentItem | null) => void;
  actionLoading: boolean;
  actionError: string | null;
  clearActionError: () => void;

  updateStatus: (appointmentId: string, nextStatus: 'Đã hoàn thành' | 'Hủy') => Promise<boolean>;
  reschedule: (
    appointmentId: string,
    sessionDate: string,
    startTime: string,
    endTime: string,
  ) => Promise<boolean>;
  refresh: () => void;
}

export const TrainerAppointmentsContext = createContext<TrainerAppointmentsContextValue | null>(
  null,
);

export function useTrainerAppointments(): TrainerAppointmentsContextValue {
  const ctx = useContext(TrainerAppointmentsContext);
  if (!ctx) {
    throw new Error('useTrainerAppointments must be used within TrainerAppointmentsProvider');
  }
  return ctx;
}
