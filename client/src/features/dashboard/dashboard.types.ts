export interface RevenuePoint {
  date: string;
  revenue: number | string;
}

export interface HourlyOccupancy {
  hourSlot: string;
  activeMembers: number | string;
  maxCapacity: number | string;
  occupancyRate: number | string;
}

export interface BranchCheckIn {
  macheckin: string;
  mahoivien: string;
  hoten: string;
  tenhang: string;
  thoigianvao: string;
  thoigianra: string | null;
}

export interface BranchDashboard {
  branchId: string;
  date: string;
  occupancyDate: string;
  maxCapacity: number | string;
  currentActiveMembers: number | string;
  revenueSeries: RevenuePoint[];
  hourlyOccupancy: HourlyOccupancy[];
  checkInsToday: BranchCheckIn[];
}
