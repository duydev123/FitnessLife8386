import { apiClient } from '../../services/apiClient';
import type {
  BranchService,
  MemberCareLists,
  TrainerReport,
} from './memberCare.types';

export const memberCareApi = {
  async getLists(expiringWithinDays: number, inactiveDays: number, signal?: AbortSignal) {
    const query = new URLSearchParams({
      expiringWithinDays: String(expiringWithinDays),
      inactiveDays: String(inactiveDays),
    });
    const response = await apiClient.get<MemberCareLists>(`/member-care/lists?${query}`, { signal });
    return response.data;
  },

  async getServices(signal?: AbortSignal): Promise<BranchService[]> {
    const response = await apiClient.get<BranchService[]>('/member-care/services', { signal });
    return response.data;
  },

  async getTrainerReport(month: string, signal?: AbortSignal): Promise<TrainerReport> {
    const query = new URLSearchParams({ month });
    const response = await apiClient.get<TrainerReport>(`/member-care/pt-performance?${query}`, { signal });
    return response.data;
  },

  async setServiceStatus(serviceId: string, isActive: boolean): Promise<void> {
    await apiClient.patch('/member-care/services/toggle', { serviceId, isActive });
  },
};
