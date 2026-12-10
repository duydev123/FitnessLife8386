import { env } from '../../config/env';
import { apiClient } from '../../services/apiClient';
import { authStorage } from '../../services/authStorage';
import { ApiClientError } from '../../types/api.types';
import type {
  HqBranchCatalogItem,
  HqCatalogSummary,
  HqMembershipTierItem,
  HqOverviewPeriod,
  HqOverviewResponse,
  HqPackageCatalogItem,
  HqPayrollCommissionListResponse,
  HqPayrollOverviewResponse,
  HqPayrollStaffDetail,
  HqProductCatalogItem,
  HqStaffDetail,
  HqStaffListResponse,
  HqTransferResult,
  HqWorkHistoryItem,
  PaginatedList,
} from './hq.types';

function toQueryString(params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      sp.set(k, String(v));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const hqApi = {
  // 1. hq-overview (calls documented Stitch route GET /api/v1/reports/hq/overview)
  async getOverview(params: {
    period: HqOverviewPeriod;
    from?: string;
    to?: string;
    signal?: AbortSignal;
  }): Promise<HqOverviewResponse> {
    const qs = toQueryString({
      period: params.period,
      from: params.period === 'custom' ? params.from : undefined,
      to: params.period === 'custom' ? params.to : undefined,
    });
    const res = await apiClient.get<HqOverviewResponse>(`/reports/hq/overview${qs}`, {
      signal: params.signal,
    });
    return res.data;
  },

  async refreshOverviewViews(): Promise<{ refreshedViews: string[]; refreshedAt: string }> {
    const res = await apiClient.post<{ refreshedViews: string[]; refreshedAt: string }>(
      '/reports/hq/overview/refresh',
    );
    return res.data;
  },

  // 2. hq-catalog
  async getCatalogSummary(signal?: AbortSignal): Promise<HqCatalogSummary> {
    const res = await apiClient.get<HqCatalogSummary>('/hq/catalog/summary', { signal });
    return res.data;
  },

  async listBranches(params: {
    search?: string;
    status?: string;
    sort?: 'code' | 'name' | 'capacity_desc';
    page?: number;
    pageSize?: number;
    signal?: AbortSignal;
  }): Promise<PaginatedList<HqBranchCatalogItem>> {
    const qs = toQueryString({
      search: params.search,
      status: params.status ?? 'all',
      sort: params.sort ?? 'code',
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 10,
    });
    const res = await apiClient.get<PaginatedList<HqBranchCatalogItem>>(`/hq/branches${qs}`, {
      signal: params.signal,
    });
    return res.data;
  },

  async createBranch(body: {
    branchId?: string;
    branchName: string;
    status: string;
    address: string;
    phone: string;
    openTime: string;
    closeTime: string;
    capacity: number;
  }): Promise<HqBranchCatalogItem> {
    const res = await apiClient.post<HqBranchCatalogItem>('/hq/branches', body);
    return res.data;
  },

  async updateBranch(
    branchId: string,
    body: Partial<{
      branchName: string;
      status: string;
      address: string;
      phone: string;
      openTime: string;
      closeTime: string;
      capacity: number;
    }>,
  ): Promise<HqBranchCatalogItem> {
    const res = await apiClient.patch<HqBranchCatalogItem>(
      `/hq/branches/${encodeURIComponent(branchId)}`,
      body,
    );
    return res.data;
  },

  async deleteBranch(branchId: string): Promise<{ deleted: boolean; id: string }> {
    const res = await apiClient.delete<{ deleted: boolean; id: string }>(
      `/hq/branches/${encodeURIComponent(branchId)}`,
    );
    return res.data;
  },

  async listPackages(params: {
    search?: string;
    category?: string;
    sort?: 'code' | 'price_asc' | 'price_desc';
    page?: number;
    pageSize?: number;
    signal?: AbortSignal;
  }): Promise<PaginatedList<HqPackageCatalogItem>> {
    // UI-13: always send 'PT 1-1' to API when filtering PT
    const category = params.category === 'PT' ? 'PT 1-1' : (params.category ?? 'all');
    const qs = toQueryString({
      search: params.search,
      category,
      sort: params.sort ?? 'code',
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 10,
    });
    const res = await apiClient.get<PaginatedList<HqPackageCatalogItem>>(`/hq/packages${qs}`, {
      signal: params.signal,
    });
    return res.data;
  },

  async createPackage(body: {
    packageId?: string;
    packageName: string;
    category: 'Gym' | 'Yoga' | 'PT 1-1' | 'Spa';
    durationDays: number | null;
    ptSessions: number | null;
    unitPrice: number;
  }): Promise<HqPackageCatalogItem> {
    const res = await apiClient.post<HqPackageCatalogItem>('/hq/packages', body);
    return res.data;
  },

  async updatePackage(
    packageId: string,
    body: {
      packageName?: string;
      durationDays?: number | null;
      ptSessions?: number | null;
      unitPrice?: number;
    },
  ): Promise<HqPackageCatalogItem> {
    const res = await apiClient.patch<HqPackageCatalogItem>(
      `/hq/packages/${encodeURIComponent(packageId)}`,
      body,
    );
    return res.data;
  },

  async deletePackage(packageId: string): Promise<{ deleted: boolean; id: string }> {
    const res = await apiClient.delete<{ deleted: boolean; id: string }>(
      `/hq/packages/${encodeURIComponent(packageId)}`,
    );
    return res.data;
  },

  async listProducts(params: {
    search?: string;
    productType?: string;
    sort?: 'code' | 'price_asc' | 'price_desc';
    page?: number;
    pageSize?: number;
    signal?: AbortSignal;
  }): Promise<PaginatedList<HqProductCatalogItem>> {
    const qs = toQueryString({
      search: params.search,
      productType: params.productType ?? 'all',
      sort: params.sort ?? 'code',
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 10,
    });
    const res = await apiClient.get<PaginatedList<HqProductCatalogItem>>(`/hq/products${qs}`, {
      signal: params.signal,
    });
    return res.data;
  },

  async createProduct(body: {
    productId?: string;
    productName: string;
    productType: string;
    unitPrice: number;
  }): Promise<HqProductCatalogItem> {
    const res = await apiClient.post<HqProductCatalogItem>('/hq/products', body);
    return res.data;
  },

  async updateProduct(
    productId: string,
    body: {
      productName?: string;
      productType?: string;
      unitPrice?: number;
    },
  ): Promise<HqProductCatalogItem> {
    const res = await apiClient.patch<HqProductCatalogItem>(
      `/hq/products/${encodeURIComponent(productId)}`,
      body,
    );
    return res.data;
  },

  async deleteProduct(productId: string): Promise<{ deleted: boolean; id: string }> {
    const res = await apiClient.delete<{ deleted: boolean; id: string }>(
      `/hq/products/${encodeURIComponent(productId)}`,
    );
    return res.data;
  },

  async listTiers(signal?: AbortSignal): Promise<HqMembershipTierItem[]> {
    const res = await apiClient.get<HqMembershipTierItem[]>('/hq/tiers', { signal });
    return res.data;
  },

  async updateTier(
    tierId: string,
    body: { spendThreshold: number; discountPercent: number },
  ): Promise<HqMembershipTierItem> {
    const res = await apiClient.patch<HqMembershipTierItem>(
      `/hq/tiers/${encodeURIComponent(tierId)}`,
      body,
    );
    return res.data;
  },

  // 3. hq-hr-transfers
  async listStaff(params: {
    search?: string;
    branchId?: string;
    role?: string;
    page?: number;
    pageSize?: number;
    signal?: AbortSignal;
  }): Promise<HqStaffListResponse> {
    const qs = toQueryString({
      search: params.search,
      branchId: params.branchId ?? 'all',
      role: params.role ?? 'all',
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 10,
    });
    const res = await apiClient.get<HqStaffListResponse>(`/hq/staff${qs}`, {
      signal: params.signal,
    });
    return res.data;
  },

  async getStaffDetail(staffId: string): Promise<HqStaffDetail> {
    const res = await apiClient.get<HqStaffDetail>(`/hq/staff/${encodeURIComponent(staffId)}`);
    return res.data;
  },

  async createStaff(body: {
    staffId?: string;
    branchId: string;
    fullName: string;
    phone: string;
    email?: string | null;
    cccd: string;
    gender?: 'Nam' | 'Nữ' | null;
    birthDate?: string | null;
    address?: string | null;
    role: string;
    baseSalary: number;
    startDate?: string;
  }): Promise<HqStaffDetail> {
    const res = await apiClient.post<HqStaffDetail>('/hq/staff', body);
    return res.data;
  },

  async updateStaff(
    staffId: string,
    body: {
      fullName?: string;
      phone?: string;
      email?: string | null;
      gender?: 'Nam' | 'Nữ' | null;
      birthDate?: string | null;
      address?: string | null;
      baseSalary?: number;
    },
  ): Promise<HqStaffDetail> {
    const res = await apiClient.patch<HqStaffDetail>(
      `/hq/staff/${encodeURIComponent(staffId)}`,
      body,
    );
    return res.data;
  },

  async transferStaff(
    staffId: string,
    body: { toBranchId: string; newRole?: string; effectiveDate?: string },
  ): Promise<HqTransferResult> {
    const res = await apiClient.post<HqTransferResult>(
      `/hq/staff/${encodeURIComponent(staffId)}/transfer`,
      body,
    );
    return res.data;
  },

  async listTransferHistory(params: {
    search?: string;
    branchId?: string;
    fromDate?: string;
    toDate?: string;
    status?: 'all' | 'active' | 'ended';
    page?: number;
    pageSize?: number;
    signal?: AbortSignal;
  }): Promise<PaginatedList<HqWorkHistoryItem>> {
    const qs = toQueryString({
      search: params.search,
      branchId: params.branchId ?? 'all',
      fromDate: params.fromDate,
      toDate: params.toDate,
      status: params.status ?? 'all',
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 12,
    });
    const res = await apiClient.get<PaginatedList<HqWorkHistoryItem>>(
      `/hq/staff/transfer-history${qs}`,
      { signal: params.signal },
    );
    return res.data;
  },

  // 4. hq-payroll-commission (UIDEC-07 dynamic payroll & CSV export)
  async getPayrollOverview(params: {
    month?: number;
    year?: number;
    half?: 'full' | 'h1' | 'h2';
    branchId?: string;
    role?: string;
    search?: string;
    page?: number;
    pageSize?: number;
    signal?: AbortSignal;
  }): Promise<HqPayrollOverviewResponse> {
    const qs = toQueryString({
      month: params.month,
      year: params.year,
      half: params.half ?? 'full',
      branchId: params.branchId ?? 'all',
      role: params.role ?? 'all',
      search: params.search,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 10,
    });
    const res = await apiClient.get<HqPayrollOverviewResponse>(`/hq/payroll${qs}`, {
      signal: params.signal,
    });
    return res.data;
  },

  async listPayrollCommissions(params: {
    month?: number;
    year?: number;
    half?: 'full' | 'h1' | 'h2';
    branchId?: string;
    trainerSearch?: string;
    status?: 'all' | 'eligible' | 'ineligible';
    page?: number;
    pageSize?: number;
    signal?: AbortSignal;
  }): Promise<HqPayrollCommissionListResponse> {
    const qs = toQueryString({
      month: params.month,
      year: params.year,
      half: params.half ?? 'full',
      branchId: params.branchId ?? 'all',
      trainerSearch: params.trainerSearch,
      status: params.status ?? 'all',
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 10,
    });
    const res = await apiClient.get<HqPayrollCommissionListResponse>(
      `/hq/payroll/commissions${qs}`,
      { signal: params.signal },
    );
    return res.data;
  },

  async getPayrollStaffDetail(
    staffId: string,
    params: { month?: number; year?: number; half?: 'full' | 'h1' | 'h2' },
  ): Promise<HqPayrollStaffDetail> {
    const qs = toQueryString({
      month: params.month,
      year: params.year,
      half: params.half ?? 'full',
    });
    const res = await apiClient.get<HqPayrollStaffDetail>(
      `/hq/payroll/staff/${encodeURIComponent(staffId)}${qs}`,
    );
    return res.data;
  },

  async downloadPayrollCsv(params: {
    type: 'summary' | 'commissions' | 'branches';
    month?: number;
    year?: number;
    half?: 'full' | 'h1' | 'h2';
    branchId?: string;
  }): Promise<void> {
    const qs = toQueryString({
      type: params.type,
      month: params.month,
      year: params.year,
      half: params.half ?? 'full',
      branchId: params.branchId ?? 'all',
    });
    const session = authStorage.getSession();
    const headers = new Headers();
    if (session?.accessToken) {
      headers.set('Authorization', `Bearer ${session.accessToken}`);
    }
    const response = await fetch(`${env.apiBaseUrl}/hq/payroll/export${qs}`, {
      method: 'GET',
      headers,
    });
    if (!response.ok) {
      throw new ApiClientError(response.status, 'EXPORT_FAILED', 'Không thể xuất tệp CSV bảng lương');
    }
    const blob = await response.blob();
    const disposition = response.headers.get('content-disposition') ?? '';
    const match = disposition.match(/filename="([^"]+)"/i);
    const filename = match?.[1] ?? `bang-luong-${params.type}.csv`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
