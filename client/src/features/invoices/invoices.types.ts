export type InvoiceStatus = 'Chưa thanh toán' | 'Đã thanh toán' | 'Đã hủy';
export type InvoiceChannel = 'Online' | 'Offline';
export type PaymentMethod = 'Tiền mặt' | 'VNPay' | 'Thẻ';

export interface InvoiceSummary {
  invoiceId: string;
  branchId: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  staffId: string | null;
  staffName: string | null;
  channel: InvoiceChannel;
  paymentMethod: PaymentMethod;
  subtotal: number | string;
  discount: number | string;
  total: number | string;
  status: InvoiceStatus;
  createdAt: string;
  cancelledAt: string | null;
  cancellationReason: string | null;
}

export interface InvoiceItem {
  type: 'product' | 'service';
  itemId: string;
  name: string;
  quantity: number | string;
  unitPrice: number | string;
  total: number | string;
}

export interface InvoiceDetail extends InvoiceSummary {
  branchName: string;
  memberEmail: string;
  items: InvoiceItem[];
}
