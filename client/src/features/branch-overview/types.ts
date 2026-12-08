export type OverviewPeriod = 'this_month' | 'last_month' | 'custom';
export type CheckinStatusFilter = 'all' | 'active' | 'completed';

export interface BranchInfo {
  branchId: string;
  branchName: string;
  address: string;
  status: string;
  openTime: string;
  closeTime: string;
  capacity: number;
}

export interface BranchOverviewKpis {
  monthlyRevenue: number;
  revenuePeriodLabel: string;
  todayCheckins: number;
  currentlyTraining: number;
  capacity: number;
  currentOccupancyPct: number;
}

export interface DailyRevenuePoint {
  date: string;
  label: string;
  revenue: number;
}

export interface HourlyOccupancyPoint {
  hour: string;
  activeCount: number;
  occupancyPct: number;
}

export interface BranchOverviewData {
  branch: BranchInfo;
  period: {
    type: OverviewPeriod;
    from: string;
    to: string;
    rangeLabel: string;
  };
  kpis: BranchOverviewKpis;
  dailyRevenue: DailyRevenuePoint[];
  hourlyOccupancy: {
    date: string;
    dateLabel: string;
    asOfTime: string;
    peakOccupancyPct: number;
    peakHour: string | null;
    points: HourlyOccupancyPoint[];
  };
  generatedAt: string;
}

export interface TodayCheckinRow {
  checkInId: string;
  memberId: string;
  fullName: string;
  tierName: 'Silver' | 'Gold' | 'Platinum' | string;
  checkInTime: string;
  checkOutTime: string | null;
  durationMinutes: number;
  status: 'active' | 'completed';
}

export interface TodayCheckinsPage {
  items: TodayCheckinRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  generatedAt: string;
}
