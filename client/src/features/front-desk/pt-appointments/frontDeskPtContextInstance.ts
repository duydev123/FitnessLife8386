import { createContext, useContext } from 'react';
import type { PtBranchBoardResponse } from '../types';

export type PtBoardViewMode = 'day' | 'week' | 'list';
export type PtBoardAppointment = PtBranchBoardResponse['items'][number];

export interface FrontDeskPtContextValue {
  data: PtBranchBoardResponse | null;
  loading: boolean;
  error: string | null;

  selectedDate: string; // YYYY-MM-DD
  setSelectedDate: (iso: string) => void;
  goToPrev: () => void;
  goToNext: () => void;
  goToToday: () => void;

  trainerFilter: string;
  setTrainerFilter: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  search: string;
  setSearch: (v: string) => void;
  viewMode: PtBoardViewMode;
  setViewMode: (m: PtBoardViewMode) => void;

  selectedAppointment: PtBoardAppointment | null;
  setSelectedAppointment: (a: PtBoardAppointment | null) => void;

  actionLoading: boolean;
  actionError: string | null;
  clearActionError: () => void;

  bookAppointment: (payload: {
    memberId: string;
    staffId: string;
    sessionDate: string;
    startTime: string;
    endTime: string;
  }) => Promise<boolean>;
  updateStatus: (appointmentId: string, status: 'Đã hoàn thành' | 'Hủy') => Promise<boolean>;
  reschedule: (
    appointmentId: string,
    sessionDate: string,
    startTime: string,
    endTime: string,
  ) => Promise<boolean>;
  refresh: () => void;
}

export const FrontDeskPtContext = createContext<FrontDeskPtContextValue | null>(null);

export function useFrontDeskPt(): FrontDeskPtContextValue {
  const ctx = useContext(FrontDeskPtContext);
  if (!ctx) {
    throw new Error('useFrontDeskPt must be used within FrontDeskPtProvider');
  }
  return ctx;
}
