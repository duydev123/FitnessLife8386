export interface PosPackageItemDto {
  packageId: string;
  packageName: string;
  category: 'Gym' | 'Yoga' | 'PT 1-1' | 'Spa' | string;
  durationDays: number | null;
  ptSessions: number | null;
  unitPrice: number;
  branchStatus: 'Đang hoạt động' | 'Tạm ngừng';
}

export interface PosProductItemDto {
  productId: string;
  productName: string;
  productType: string;
  unitPrice: number;
  stockQty: number;
  stockStatus: string;
}

export interface PosCatalogResponseDto {
  branchId: string;
  branchName: string;
  packages: PosPackageItemDto[];
  products: PosProductItemDto[];
}

export interface PosCheckoutReceiptDto {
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
  paymentMethod: 'Tiền mặt' | 'VNPay' | 'Thẻ';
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
