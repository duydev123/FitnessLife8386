export type MemberPackageStatus = 'active' | 'expiring' | 'expired' | 'none';

export interface MembersSummaryKpisDto {
  totalMembers: number;
  newThisMonth: number;
  activePackages: number;
  expiringSoon: number;
}

export interface MemberListItemDto {
  memberId: string;
  fullName: string;
  phone: string;
  email: string;
  nationalId: string;
  gender: 'Nam' | 'Nữ';
  birthDate: string; // YYYY-MM-DD
  registeredDate: string; // YYYY-MM-DD
  tierId: string;
  tierName: 'Silver' | 'Gold' | 'Platinum' | string;
  discountRate: number; // 0..1
  annualSpending: number;
  loyaltyPoints: number;
  packageStatus: MemberPackageStatus;
  activePackageName: string | null;
  activePackageExpiry: string | null;
  ptSessionsRemaining: number;
}

export interface MembersListResponseDto {
  kpis: MembersSummaryKpisDto;
  items: MemberListItemDto[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface MemberSubscriptionItemDto {
  subscriptionId: string;
  packageId: string;
  packageName: string;
  category: string;
  invoiceId: string;
  startDate: string;
  endDate: string;
  status: string;
  ptSessionsRemaining: number;
}

export interface MemberRecentInvoiceDto {
  invoiceId: string;
  createdAt: string;
  finalAmount: number;
  paymentMethod: string;
  channel: string;
  status: string;
}

export interface MemberRecentCheckinDto {
  checkInId: string;
  branchName: string;
  checkInTime: string;
  checkOutTime: string | null;
}

export interface MemberDetailDto extends MemberListItemDto {
  subscriptions: MemberSubscriptionItemDto[];
  recentInvoices: MemberRecentInvoiceDto[];
  recentCheckins: MemberRecentCheckinDto[];
}
