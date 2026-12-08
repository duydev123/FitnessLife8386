export type InvoiceStatus = 'Chưa thanh toán' | 'Đã thanh toán' | 'Đã hủy';
export type InvoiceChannel = 'Online' | 'Offline';
export type PaymentMethod = 'Tiền mặt' | 'VNPay' | 'Thẻ';

export interface InvoiceSummaryKpis {
  total: number;
  paid: number;
  unpaid: number;
  cancelled: number;
}

export interface InvoiceListItem {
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

export interface InvoiceListResponse {
  branchId: string;
  branchName: string;
  from: string;
  to: string;
  kpis: InvoiceSummaryKpis;
  items: InvoiceListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface InvoiceServiceItem {
  packageId: string;
  packageName: string;
  category: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface InvoiceProductItem {
  productId: string;
  productName: string;
  productType: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface InvoiceDetail extends InvoiceListItem {
  branchName: string;
  serviceItems: InvoiceServiceItem[];
  productItems: InvoiceProductItem[];
}
