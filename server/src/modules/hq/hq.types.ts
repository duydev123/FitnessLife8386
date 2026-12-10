export type HqOverviewPeriod = 'this_month' | 'last_month' | 'custom';

export interface HqBranchRevenueItemDto {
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

export interface HqTierDistributionItemDto {
  tierCode: 'UNRANKED' | 'SILVER' | 'GOLD' | 'PLATINUM' | string;
  tierName: string;
  memberCount: number;
  percentage: number;
}

export interface HqTopPackageItemDto {
  rank: number;
  packageId: string;
  packageName: string;
  category: string;
  soldCount: number;
  revenue: number;
  shareOfTopPct: number;
}

export interface HqOverviewResponseDto {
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
  branchRevenues: HqBranchRevenueItemDto[];
  tierDistribution: {
    totalMembers: number;
    items: HqTierDistributionItemDto[];
  };
  topPackages6m: {
    windowFrom: string;
    windowTo: string;
    items: HqTopPackageItemDto[];
  };
  generatedAt: string;
}

export interface HqCatalogSummaryDto {
  branchesCount: number;
  packagesCount: number;
  productsCount: number;
  tiersCount: number;
}

export interface HqBranchCatalogItemDto {
  branchId: string;
  branchName: string;
  status: string;
  address: string;
  phone: string;
  openTime: string;
  closeTime: string;
  capacity: number;
  referenced: boolean;
}

export interface HqPackageCatalogItemDto {
  packageId: string;
  packageName: string;
  category: string;
  categoryLabel: string;
  durationDays: number | null;
  durationLabel: string;
  ptSessions: number | null;
  unitPrice: number;
  referenced: boolean;
}

export interface HqProductCatalogItemDto {
  productId: string;
  productName: string;
  productType: string;
  unitPrice: number;
  totalStockAcrossBranches: number;
  referenced: boolean;
}

export interface HqMembershipTierItemDto {
  tierId: string;
  tierName: string;
  spendThreshold: number;
  discountRate: number;
  discountPercent: number;
  pointsPolicy: string;
  memberCount: number;
}

export interface PaginatedListDto<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface HqStaffKpisDto {
  totalStaff: number;
  trainersCount: number;
  frontDeskCount: number;
  managersCount: number;
}

export interface HqStaffItemDto {
  staffId: string;
  fullName: string;
  role: string;
  roleGroupLabel: string;
  branchId: string;
  branchName: string;
  phone: string;
  email: string | null;
  cccd: string;
  gender: string | null;
  birthDate: string | null;
  address: string | null;
  baseSalary: number;
  startDate: string | null;
  monthlyTransfers: number;
  maxMonthlyTransfers: number;
  remainingTransfers: number;
  transferLimitReached: boolean;
}

export interface HqStaffListResponseDto extends PaginatedListDto<HqStaffItemDto> {
  kpis: HqStaffKpisDto;
  transferReferenceMonth: {
    month: number;
    year: number;
  };
}

export interface HqWorkHistoryItemDto {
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

export interface HqStaffDetailDto extends HqStaffItemDto {
  workHistory: HqWorkHistoryItemDto[];
  upcomingPtSessionsAtCurrentBranch: number;
}

export interface HqTransferResultDto {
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

export interface HqPayrollBranchCommissionSliceDto {
  branchId: string;
  branchName: string;
  sessionsCount: number;
  commissionAmount: number;
}

export interface HqPayrollStaffRowDto {
  staffId: string;
  fullName: string;
  role: string;
  currentBranchId: string;
  currentBranchName: string;
  baseSalary: number;
  completedSessions: number;
  ptCommission: number;
  totalIncome: number;
  allocations: HqPayrollBranchCommissionSliceDto[];
}

export interface HqPayrollCommissionRecordDto {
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

export interface HqBranchPayrollAllocationDto {
  branchId: string;
  branchName: string;
  staffCount: number;
  allocatedBaseSalary: number;
  ptSessionsCount: number;
  allocatedPtCommission: number;
  totalBranchPayroll: number;
}

export interface HqPayrollOverviewResponseDto {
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
  summary: PaginatedListDto<HqPayrollStaffRowDto>;
  branchAllocations: HqBranchPayrollAllocationDto[];
  calculatedAt: string;
}

export interface HqPayrollStaffDetailDto {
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
  commissionByBranch: HqPayrollBranchCommissionSliceDto[];
}
