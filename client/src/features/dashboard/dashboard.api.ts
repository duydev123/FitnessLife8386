import { apiClient } from '../../services/apiClient';
import type { BranchDashboard } from './dashboard.types';

export const dashboardApi = {
  async getBranchOverview(
    params: { date: string; occupancyDate: string; revenueFrom: string; revenueTo: string },
    signal?: AbortSignal,
  ): Promise<BranchDashboard> {
    const query = new URLSearchParams(params);
    const response = await apiClient.get<BranchDashboard>(`/dashboard/overview?${query}`, { signal });
    return response.data;
  },
};
