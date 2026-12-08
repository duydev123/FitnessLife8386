export interface MonthlyCheckinStat {
  thang: string;
  maChiNhanh: string;
  tenChiNhanh: string;
  soLuotCheckIn: number;
  soHoiVienDuyNhat: number;
}

export interface MonthlyRevenueStat {
  thang: string;
  maChiNhanh: string;
  tenChiNhanh: string;
  kenhLap: 'Quầy' | 'Online';
  soHoaDon: number;
  tongTienHang: number;
  tongGiamGia: number;
  doanhThuThucThu: number;
}

export interface BranchOverviewReport {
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

export interface HqOverviewReport {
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

export interface RefreshMvResult {
  refreshedViews: string[];
  refreshedAt: string;
  durationMs: number;
}

