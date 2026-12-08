import { apiClient } from '../../../services/apiClient';
import type {
  PtAppointmentsResponse,
  PtRatingsStatsResponse,
  PtSchedulesResponse,
  ScheduleStatus,
} from '../types';

export const ptApi = {
  async listSchedules(branchId?: string): Promise<PtSchedulesResponse> {
    const q = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
    const res = await apiClient.get<PtSchedulesResponse>(`/pt/schedules${q}`);
    return res.data;
  },

  async createSchedule(payload: {
    branchId?: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }): Promise<{ scheduleId: string }> {
    const res = await apiClient.post<{ scheduleId: string }>('/pt/schedules', payload);
    return res.data;
  },

  async updateScheduleStatus(scheduleId: string, status: ScheduleStatus): Promise<void> {
    await apiClient.patch(`/pt/schedules/${encodeURIComponent(scheduleId)}`, { status });
  },

  async updateScheduleTime(
    scheduleId: string,
    payload: { dayOfWeek: number; startTime: string; endTime: string },
  ): Promise<void> {
    await apiClient.patch(`/pt/schedules/${encodeURIComponent(scheduleId)}/time`, payload);
  },

  async deleteSchedule(scheduleId: string): Promise<void> {
    await apiClient.delete(`/pt/schedules/${encodeURIComponent(scheduleId)}`);
  },

  async listAppointments(params: {
    branchId?: string;
    from: string;
    to: string;
    status: string;
  }): Promise<PtAppointmentsResponse> {
    const q = new URLSearchParams({
      from: params.from,
      to: params.to,
      status: params.status,
    });
    if (params.branchId) q.set('branchId', params.branchId);
    const res = await apiClient.get<PtAppointmentsResponse>(`/pt/appointments?${q.toString()}`);
    return res.data;
  },

  async updateAppointmentStatus(
    appointmentId: string,
    status: 'Đã hoàn thành' | 'Hủy',
  ): Promise<void> {
    await apiClient.patch(`/pt/appointments/${encodeURIComponent(appointmentId)}/status`, {
      status,
    });
  },

  async rescheduleAppointment(
    appointmentId: string,
    payload: { sessionDate: string; startTime: string; endTime: string },
  ): Promise<void> {
    await apiClient.patch(
      `/pt/appointments/${encodeURIComponent(appointmentId)}/reschedule`,
      payload,
    );
  },

  async getStats(params: {
    branchId?: string;
    month: number;
    year: number;
    stars?: number;
    sort: 'newest' | 'oldest' | 'highest' | 'lowest';
    page: number;
    pageSize: number;
  }): Promise<PtRatingsStatsResponse> {
    const q = new URLSearchParams({
      month: String(params.month),
      year: String(params.year),
      sort: params.sort,
      page: String(params.page),
      pageSize: String(params.pageSize),
    });
    if (params.branchId) q.set('branchId', params.branchId);
    if (params.stars !== undefined) q.set('stars', String(params.stars));
    const res = await apiClient.get<PtRatingsStatsResponse>(`/pt/stats?${q.toString()}`);
    return res.data;
  },
};
