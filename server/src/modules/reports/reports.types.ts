export type OverviewPeriod = 'this_month' | 'last_month' | 'custom';
export type CheckinStatusFilter = 'all' | 'active' | 'completed';

export interface BranchInfoDto {
  branchId: string;
  branchName: string;
  address: string;
  status: string;
  openTime: string;
  closeTime: string;
  capacity: number;
}

export interface BranchOverviewKpisDto {
  monthlyRevenue: number;
  revenuePeriodLabel: string;
  todayCheckins: number;
  currentlyTraining: number;
  capacity: number;
  currentOccupancyPct: number;
}

export interface DailyRevenuePointDto {
  date: string; // YYYY-MM-DD
  label: string; // DD/MM
  revenue: number; // VND
}

export interface HourlyOccupancyPointDto {
  hour: string; // HH:00
  activeCount: number;
  occupancyPct: number;
}

export interface BranchOverviewDto {
  branch: BranchInfoDto;
  period: {
    type: OverviewPeriod;
    from: string; // YYYY-MM-DD
    to: string; // YYYY-MM-DD
    rangeLabel: string; // e.g. 01/12 - 07/12/2026
  };
  kpis: BranchOverviewKpisDto;
  dailyRevenue: DailyRevenuePointDto[];
  hourlyOccupancy: {
    date: string; // YYYY-MM-DD
    dateLabel: string; // DD/MM
    asOfTime: string; // HH:mm
    peakOccupancyPct: number;
    peakHour: string | null;
    points: HourlyOccupancyPointDto[];
  };
  generatedAt: string; // ISO string
}

export interface TodayCheckinRowDto {
  checkInId: string;
  memberId: string;
  fullName: string;
  tierName: 'Silver' | 'Gold' | 'Platinum' | string;
  checkInTime: string; // ISO string
  checkOutTime: string | null; // ISO string | null
  durationMinutes: number;
  status: 'active' | 'completed';
}

export interface TodayCheckinsPageDto {
  items: TodayCheckinRowDto[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  generatedAt: string;
}

export interface MonthlyRevenueRowDto {
  month: string;
  branchId: string;
  branchName: string;
  channel: string;
  invoiceCount: number;
  grossAmount: number;
  discountAmount: number;
  netRevenue: number;
}

export interface MonthlyCheckinRowDto {
  month: string;
  branchId: string;
  branchName: string;
  checkinCount: number;
  uniqueMemberCount: number;
}
