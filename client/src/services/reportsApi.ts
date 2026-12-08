import { apiClient } from './apiClient';

export interface BranchOverviewReportDto {
  branch: {
    maChiNhanh: string;
    tenChiNhanh: string;
    trangThai: string;
    gioMoCua: string;
    gioDongCua: string;
    sucChua: number;
    activeCheckins: number;
    occupancyRate: number;
  };
  kpis: {
    monthlyCheckins: number;
    uniqueMembersThisMonth: number;
    monthlyRevenue: number;
    activeMemberships: number;
    lowStockCount: number;
  };
  activeCheckins: Array<{
    maCheckIn: string;
    maHoiVien: string;
    hoTen: string;
    maHang: string;
    thoiGianVao: string;
  }>;
  checkinTrend: Array<{
    thang: string;
    soLuotCheckIn: number;
    soHoiVienDuyNhat: number;
  }>;
  revenueTrend: Array<{
    thang: string;
    doanhThuThucThu: number;
    soHoaDon: number;
  }>;
  channelSplit: Array<{
    kenhLap: string;
    doanhThuThucThu: number;
    soHoaDon: number;
  }>;
}

export interface HqOverviewReportDto {
  kpis: {
    totalBranches: number;
    activeBranches: number;
    totalActiveOccupancy: number;
    totalCapacity: number;
    systemOccupancyRate: number;
    monthlyCheckins: number;
    monthlyRevenue: number;
    totalMembers: number;
  };
  branchLeaderboard: Array<{
    maChiNhanh: string;
    tenChiNhanh: string;
    trangThai: string;
    sucChua: number;
    activeCheckins: number;
    occupancyRate: number;
    monthlyCheckins: number;
    monthlyRevenue: number;
  }>;
  monthlyTrend: Array<{
    thang: string;
    soLuotCheckIn: number;
    doanhThuThucThu: number;
  }>;
  channelSplit: Array<{
    kenhLap: string;
    doanhThuThucThu: number;
    soHoaDon: number;
  }>;
}

export interface RefreshMvResultDto {
  refreshedViews: string[];
  refreshedAt: string;
  durationMs: number;
}

export const reportsApi = {
  getBranchOverview: (branchId: string) =>
    apiClient.get<BranchOverviewReportDto>(`/reports/branches/${encodeURIComponent(branchId)}/overview`),

  getHqOverview: () => apiClient.get<HqOverviewReportDto>('/reports/hq/overview'),

  refreshMaterializedViews: () => apiClient.post<RefreshMvResultDto>('/reports/refresh'),
};

