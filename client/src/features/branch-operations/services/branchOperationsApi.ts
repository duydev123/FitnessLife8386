import { apiClient } from '../../../services/apiClient';
import type {
  BranchOperationsSummary,
  BranchServiceItem,
  BranchServiceStatus,
  MemberCareListResponse,
  TrainerPerformanceRow,
  TrainerWorkHistoryItem,
} from '../types';

export const branchOperationsApi = {
  async getSummary(params: {
    branchId?: string;
    expiringDays: number;
    inactiveDays: number;
  }): Promise<BranchOperationsSummary> {
    const q = new URLSearchParams({
      expiringDays: String(params.expiringDays),
      inactiveDays: String(params.inactiveDays),
    });
    if (params.branchId) q.set('branchId', params.branchId);
    const res = await apiClient.get<BranchOperationsSummary>(
      `/branches/operations/summary?${q.toString()}`,
    );
    return res.data;
  },

  async listExpiringMembers(params: {
    branchId?: string;
    search?: string;
    days: number;
    page: number;
    pageSize: number;
  }): Promise<MemberCareListResponse> {
    const q = new URLSearchParams({
      days: String(params.days),
      page: String(params.page),
      pageSize: String(params.pageSize),
    });
    if (params.branchId) q.set('branchId', params.branchId);
    if (params.search && params.search.trim().length > 0) q.set('search', params.search.trim());
    const res = await apiClient.get<MemberCareListResponse>(
      `/branches/operations/members/expiring?${q.toString()}`,
    );
    return res.data;
  },

  async listInactiveMembers(params: {
    branchId?: string;
    search?: string;
    inactiveDays: number;
    page: number;
    pageSize: number;
  }): Promise<MemberCareListResponse> {
    const q = new URLSearchParams({
      inactiveDays: String(params.inactiveDays),
      page: String(params.page),
      pageSize: String(params.pageSize),
    });
    if (params.branchId) q.set('branchId', params.branchId);
    if (params.search && params.search.trim().length > 0) q.set('search', params.search.trim());
    const res = await apiClient.get<MemberCareListResponse>(
      `/branches/operations/members/inactive?${q.toString()}`,
    );
    return res.data;
  },

  async listServices(branchId?: string): Promise<BranchServiceItem[]> {
    const q = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
    const res = await apiClient.get<BranchServiceItem[]>(`/branches/operations/services${q}`);
    return res.data;
  },

  async updateServiceStatus(
    packageId: string,
    status: BranchServiceStatus,
    branchId?: string,
  ): Promise<void> {
    await apiClient.patch(`/branches/operations/services/${encodeURIComponent(packageId)}`, {
      branchId,
      status,
    });
  },

  async listTrainers(params: {
    branchId?: string;
    month: number;
    year: number;
  }): Promise<TrainerPerformanceRow[]> {
    const q = new URLSearchParams({
      month: String(params.month),
      year: String(params.year),
    });
    if (params.branchId) q.set('branchId', params.branchId);
    const res = await apiClient.get<TrainerPerformanceRow[]>(
      `/branches/operations/trainers?${q.toString()}`,
    );
    return res.data;
  },

  async listTrainerWorkHistory(staffId: string): Promise<TrainerWorkHistoryItem[]> {
    const res = await apiClient.get<TrainerWorkHistoryItem[]>(
      `/branches/operations/trainers/${encodeURIComponent(staffId)}/history`,
    );
    return res.data;
  },
};
