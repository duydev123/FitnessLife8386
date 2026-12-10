export type BranchServiceStatus = 'Đang hoạt động' | 'Tạm ngừng';

export interface BranchDto {
  branchId: string;
  branchName: string;
  status: string;
  address: string;
  phone: string;
  openTime: string;
  closeTime: string;
  capacity: number;
}

export interface BranchOperationsSummaryDto {
  branchId: string;
  branchName: string;
  activeServicesCount: number;
  totalServicesCount: number;
  expiringMembersCount: number;
  inactiveMembersCount: number;
  trainersCount: number;
}

export interface MemberCareRowDto {
  subscriptionId: string;
  memberId: string;
  fullName: string;
  phone: string;
  email: string;
  tierName: string;
  packageName: string;
  expiryDate: string; // YYYY-MM-DD
  daysRemaining: number;
  lastCheckInAt: string | null;
  daysSinceLastCheckIn: number | null;
}

export interface MemberCareListResponseDto {
  items: MemberCareRowDto[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface BranchServiceItemDto {
  packageId: string;
  packageName: string;
  category: string;
  durationDays: number | null;
  unitPrice: number;
  ptSessions: number | null;
  status: BranchServiceStatus;
  updatedAt: string;
}

export interface TrainerPerformanceRowDto {
  staffId: string;
  fullName: string;
  phone: string;
  email: string | null;
  completedSessionsMonth: number;
  scheduledSessionsMonth: number;
  cancelledSessionsMonth: number;
  avgRating: number | null;
  ratingCount: number;
}

export interface TrainerWorkHistoryItemDto {
  historyId: string;
  branchId: string;
  branchName: string;
  roleAtBranch: string;
  startDate: string;
  endDate: string | null;
}
