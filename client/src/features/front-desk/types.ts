export type MemberPackageStatus = 'active' | 'expiring' | 'expired' | 'none';

export interface MembersSummaryKpis {
  totalMembers: number;
  newThisMonth: number;
  activePackages: number;
  expiringSoon: number;
}

export interface MemberListItem {
  memberId: string;
  fullName: string;
  phone: string;
  email: string;
  nationalId: string;
  gender: 'Nam' | 'Nữ';
  birthDate: string;
  registeredDate: string;
  tierId: string;
  tierName: 'Silver' | 'Gold' | 'Platinum' | string;
  discountRate: number;
  annualSpending: number;
  loyaltyPoints: number;
  packageStatus: MemberPackageStatus;
  activePackageName: string | null;
  activePackageExpiry: string | null;
  ptSessionsRemaining: number;
}

export interface MembersListResponse {
  kpis: MembersSummaryKpis;
  items: MemberListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface MemberDetail extends MemberListItem {
  subscriptions: Array<{
    subscriptionId: string;
    packageId: string;
    packageName: string;
    category: string;
    invoiceId: string;
    startDate: string;
    endDate: string;
    status: string;
    ptSessionsRemaining: number;
  }>;
  recentInvoices: Array<{
    invoiceId: string;
    createdAt: string;
    finalAmount: number;
    paymentMethod: string;
    channel: string;
    status: string;
  }>;
  recentCheckins: Array<{
    checkInId: string;
    branchName: string;
    checkInTime: string;
    checkOutTime: string | null;
  }>;
}

export interface PosPackageItem {
  packageId: string;
  packageName: string;
  category: 'Gym' | 'Yoga' | 'PT 1-1' | 'Spa' | string;
  durationDays: number | null;
  ptSessions: number | null;
  unitPrice: number;
  branchStatus: 'Đang hoạt động' | 'Tạm ngừng';
}

export interface PosProductItem {
  productId: string;
  productName: string;
  productType: string;
  unitPrice: number;
  stockQty: number;
  stockStatus: string;
}

export interface PosCatalogResponse {
  branchId: string;
  branchName: string;
  packages: PosPackageItem[];
  products: PosProductItem[];
}

export type PaymentMethod = 'Tiền mặt' | 'VNPay' | 'Thẻ';

export interface PosCheckoutReceipt {
  invoiceId: string;
  branchId: string;
  branchName: string;
  staffId: string;
  staffName: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  memberTier: string;
  memberLoyaltyPoints: number;
  createdAt: string;
  grossAmount: number;
  discountAmount: number;
  finalAmount: number;
  paymentMethod: PaymentMethod;
  channel: 'Offline';
  status: string;
  serviceItems: Array<{
    packageId: string;
    packageName: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  productItems: Array<{
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
}

export interface PtBranchTrainer {
  staffId: string;
  fullName: string;
  phone: string;
  email: string | null;
}

export interface PtBranchBoardResponse {
  branchId: string;
  branchName: string;
  openTime: string;
  closeTime: string;
  from: string;
  to: string;
  summary: {
    total: number;
    upcoming: number;
    completed: number;
    cancelled: number;
  };
  trainers: PtBranchTrainer[];
  schedules: Array<{
    scheduleId: string;
    staffId: string;
    branchId: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    durationHours: number;
    status: string;
  }>;
  items: Array<{
    appointmentId: string;
    memberId: string;
    memberName: string;
    memberPhone: string;
    staffId: string;
    staffName: string;
    branchId: string;
    subscriptionId: string | null;
    packageName: string | null;
    sessionDate: string;
    startTime: string;
    endTime: string;
    status: 'Đã đặt' | 'Đã hoàn thành' | 'Hủy';
    rating: number | null;
    comment: string | null;
  }>;
}
