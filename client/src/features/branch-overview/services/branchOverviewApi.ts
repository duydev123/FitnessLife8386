import { apiClient } from '../../../services/apiClient';
import type {
  BranchOverviewData,
  CheckinStatusFilter,
  OverviewPeriod,
  TodayCheckinsPage,
} from '../types';

export interface FetchOverviewParams {
  branchId?: string;
  period: OverviewPeriod;
  from?: string;
  to?: string;
}

export interface FetchTodayCheckinsParams {
  branchId?: string;
  search?: string;
  status: CheckinStatusFilter;
  page: number;
  pageSize: number;
}

export const branchOverviewApi = {
  async getOverview(params: FetchOverviewParams): Promise<BranchOverviewData> {
    const query = new URLSearchParams();
    query.set('period', params.period);
    if (params.branchId) query.set('branchId', params.branchId);
    if (params.period === 'custom' && params.from) query.set('from', params.from);
    if (params.period === 'custom' && params.to) query.set('to', params.to);

    const res = await apiClient.get<BranchOverviewData>(
      `/reports/branch-overview?${query.toString()}`,
    );
    return res.data;
  },

  async getTodayCheckins(params: FetchTodayCheckinsParams): Promise<TodayCheckinsPage> {
    const query = new URLSearchParams();
    query.set('status', params.status);
    query.set('page', String(params.page));
    query.set('pageSize', String(params.pageSize));
    if (params.branchId) query.set('branchId', params.branchId);
    if (params.search && params.search.trim().length > 0) {
      query.set('search', params.search.trim());
    }

    const res = await apiClient.get<TodayCheckinsPage>(
      `/reports/branch-overview/checkins?${query.toString()}`,
    );
    return res.data;
  },
};
