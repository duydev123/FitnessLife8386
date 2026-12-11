export type HqOverviewPeriod = 'this_month' | 'last_month' | 'custom';

export interface PaginatedList<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface HqBranchRevenueItem {
  rank: number;
  branchId: string;
  shortCode: string;
  branchName: string;
  status: string;
  capacity: number;
  revenue: number;
  invoiceCount: number;
  checkinCount: number;
  currentlyTraining: number;
  revenueSharePct: number;
}

export interface HqTierDistributionItem {
  tierCode: 'UNRANKED' | 'SILVER' | 'GOLD' | 'PLATINUM' | string;
  tierName: string;
  memberCount: number;
  percentage: number;
}

export interface HqTopPackageItem {
  rank: number;
  packageId: string;
  packageName: string;
  category: string;
  soldCount: number;
  revenue: number;
  shareOfTopPct: number;
}

export interface HqOverviewResponse {
  period: {
    type: HqOverviewPeriod;
    from: string;
    to: string;
    label: string;
    rangeLabel: string;
    source: 'materialized_view' | 'live_table';
  };
  kpis: {
    totalRevenue: number;
    totalInvoices: number;
    totalMembers: number;
    rankedMembers: number;
    unrankedMembers: number;
    totalCheckins: number;
    currentlyTraining: number;
    totalCapacity: number;
    systemOccupancyPct: number;
    activeBranches: number;
    totalBranches: number;
  };
  branchRevenues: HqBranchRevenueItem[];
  tierDistribution: {
    totalMembers: number;
    items: HqTierDistributionItem[];
  };
  topPackages6m: {
    windowFrom: string;
    windowTo: string;
    items: HqTopPackageItem[];
  };
  generatedAt: string;
}

export interface HqCatalogSummary {
  branchesCount: number;
  packagesCount: number;
  productsCount: number;
  tiersCount: number;
}

export interface HqBranchCatalogItem {
  branchId: string;
  branchName: string;
  status: 'Đang hoạt động' | 'Tạm dừng' | 'Đóng cửa' | string;
  address: string;
  phone: string;
  openTime: string;
  closeTime: string;
  capacity: number;
  referenced: boolean;
}

export interface HqPackageCatalogItem {
  packageId: string;
  packageName: string;
  category: 'Gym' | 'Yoga' | 'PT 1-1' | 'Spa' | string;
  categoryLabel: string;
  durationDays: number | null;
  durationLabel: string;
  ptSessions: number | null;
  unitPrice: number;
  referenced: boolean;
}

export interface HqProductCatalogItem {
  productId: string;
  productName: string;
  productType: 'Thực phẩm bổ sung' | 'Phụ kiện' | 'Đồ tập' | 'Nước uống' | string;
  unitPrice: number;
  totalStockAcrossBranches: number;
  referenced: boolean;
}

export interface HqMembershipTierItem {
  tierId: string;
  tierName: string;
  spendThreshold: number;
  discountRate: number;
  discountPercent: number;
  pointsPolicy: string;
  memberCount: number;
}

export interface HqStaffKpis {
  totalStaff: number;
  trainersCount: number;
  frontDeskCount: number;
  managersCount: number;
}

export interface HqStaffItem {
  staffId: string;
  fullName: string;
  role: string;
  roleGroupLabel: string;
  branchId: string;
  branchName: string;
  phone: string;
  email: string | null;
  cccd: string;
  gender: 'Nam' | 'Nữ' | string | null;
  birthDate: string | null;
  address: string | null;
  baseSalary: number;
  startDate: string | null;
  monthlyTransfers: number;
  maxMonthlyTransfers: number;
  remainingTransfers: number;
  transferLimitReached: boolean;
}

export interface HqStaffListResponse extends PaginatedList<HqStaffItem> {
  kpis: HqStaffKpis;
  transferReferenceMonth: {
    month: number;
    year: number;
  };
}

export interface HqWorkHistoryItem {
  historyId: string;
  staffId: string;
  fullName: string;
  roleAtBranch: string;
  branchId: string;
  branchName: string;
  startDate: string;
  endDate: string | null;
  status: 'Hiện tại' | 'Đã kết thúc';
}

export interface HqStaffDetail extends HqStaffItem {
  workHistory: HqWorkHistoryItem[];
  upcomingPtSessionsAtCurrentBranch: number;
}

export interface HqTransferResult {
  historyId: string;
  staffId: string;
  fullName: string;
  fromBranchId: string;
  toBranchId: string;
  newRole: string;
  effectiveAt: string;
  monthlyTransfersAfter: number;
  remainingTransfersAfter: number;
  warning?: string;
}

export interface HqPayrollBranchCommissionSlice {
  branchId: string;
  branchName: string;
  sessionsCount: number;
  commissionAmount: number;
}

export interface HqPayrollStaffRow {
  staffId: string;
  fullName: string;
  role: string;
  currentBranchId: string;
  currentBranchName: string;
  baseSalary: number;
  completedSessions: number;
  ptCommission: number;
  totalIncome: number;
  allocations: HqPayrollBranchCommissionSlice[];
}

export interface HqPayrollCommissionRecord {
  appointmentId: string;
  trainerId: string;
  trainerName: string;
  memberId: string;
  memberName: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  appointmentStatus: string;
  allocatedBranchId: string;
  allocatedBranchName: string;
  commissionAmount: number;
  reconcileStatus: 'Đã đối chiếu' | 'Không tính hoa hồng';
}

export interface HqBranchPayrollAllocation {
  branchId: string;
  branchName: string;
  staffCount: number;
  allocatedBaseSalary: number;
  ptSessionsCount: number;
  allocatedPtCommission: number;
  totalBranchPayroll: number;
}

export interface HqPayrollOverviewResponse {
  period: {
    month: number;
    year: number;
    half: 'full' | 'h1' | 'h2';
    from: string;
    to: string;
    label: string;
    commissionRate: number;
  };
  kpis: {
    totalPayroll: number;
    totalBaseSalary: number;
    totalPtCommission: number;
    staffCount: number;
    completedPtSessions: number;
  };
  summary: PaginatedList<HqPayrollStaffRow>;
  branchAllocations: HqBranchPayrollAllocation[];
  calculatedAt: string;
}

export interface HqPayrollCommissionListResponse extends PaginatedList<HqPayrollCommissionRecord> {
  period: {
    month: number;
    year: number;
    half: 'full' | 'h1' | 'h2';
    label: string;
    commissionRate: number;
  };
}

export interface HqPayrollStaffDetail {
  staffId: string;
  fullName: string;
  role: string;
  currentBranchId: string;
  currentBranchName: string;
  period: {
    month: number;
    year: number;
    half: 'full' | 'h1' | 'h2';
    label: string;
    commissionRate: number;
  };
  baseSalary: number;
  completedSessions: number;
  ptCommission: number;
  totalIncome: number;
  workHistoryInPeriod: Array<{
    historyId: string;
    branchId: string;
    branchName: string;
    roleAtBranch: string;
    startDate: string;
    endDate: string | null;
    daysInPeriod: number;
    allocatedBaseSalary: number;
  }>;
  commissionByBranch: HqPayrollBranchCommissionSlice[];
}
