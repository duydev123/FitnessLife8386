export type BranchServiceStatus = 'Đang hoạt động' | 'Tạm ngừng';

export interface BranchOperationsSummary {
  branchId: string;
  branchName: string;
  activeServicesCount: number;
  totalServicesCount: number;
  expiringMembersCount: number;
  inactiveMembersCount: number;
  trainersCount: number;
}

export interface MemberCareRow {
  subscriptionId: string;
  memberId: string;
  fullName: string;
  phone: string;
  email: string;
  tierName: string;
  packageName: string;
  expiryDate: string;
  daysRemaining: number;
  lastCheckInAt: string | null;
  daysSinceLastCheckIn: number | null;
}

export interface MemberCareListResponse {
  items: MemberCareRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface BranchServiceItem {
  packageId: string;
  packageName: string;
  category: string;
  durationDays: number | null;
  unitPrice: number;
  ptSessions: number | null;
  status: BranchServiceStatus;
  updatedAt: string;
}

export interface TrainerPerformanceRow {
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

export interface TrainerWorkHistoryItem {
  historyId: string;
  branchId: string;
  branchName: string;
  roleAtBranch: string;
  startDate: string;
  endDate: string | null;
}
