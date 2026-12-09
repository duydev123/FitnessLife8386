export type InvoiceStatus = 'Chưa thanh toán' | 'Đã thanh toán' | 'Đã hủy';
export type InvoiceChannel = 'Online' | 'Offline';
export type PaymentMethod = 'Tiền mặt' | 'VNPay' | 'Thẻ';

export interface InvoiceSummaryKpisDto {
  total: number;
  paid: number;
  unpaid: number;
  cancelled: number;
}

export interface InvoiceListItemDto {
  invoiceId: string;
  branchId: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  memberTier: string;
  staffId: string | null;
  staffName: string | null;
  createdAt: string;
  grossAmount: number;
  discountAmount: number;
  finalAmount: number;
  channel: InvoiceChannel;
  paymentMethod: PaymentMethod;
  status: InvoiceStatus;
  cancelledAt: string | null;
  cancelReason: string | null;
}

export interface InvoiceListResponseDto {
  branchId: string;
  branchName: string;
  from: string;
  to: string;
  kpis: InvoiceSummaryKpisDto;
  items: InvoiceListItemDto[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface InvoiceServiceItemDto {
  packageId: string;
  packageName: string;
  category: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface InvoiceProductItemDto {
  productId: string;
  productName: string;
  productType: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface InvoiceDetailDto extends InvoiceListItemDto {
  branchName: string;
  serviceItems: InvoiceServiceItemDto[];
  productItems: InvoiceProductItemDto[];
}
