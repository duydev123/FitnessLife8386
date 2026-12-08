import { apiClient } from '../../../services/apiClient';
import type { InvoiceDetail, InvoiceListResponse, PaymentMethod } from '../types';

export interface ListInvoicesParams {
  branchId?: string;
  search?: string;
  from: string;
  to: string;
  status: string;
  channel: string;
  paymentMethod: string;
  page: number;
  pageSize: number;
}

export const branchInvoicesApi = {
  async listInvoices(params: ListInvoicesParams): Promise<InvoiceListResponse> {
    const query = new URLSearchParams();
    if (params.branchId) query.set('branchId', params.branchId);
    if (params.search && params.search.trim().length > 0) query.set('search', params.search.trim());
    query.set('from', params.from);
    query.set('to', params.to);
    query.set('status', params.status);
    query.set('channel', params.channel);
    query.set('paymentMethod', params.paymentMethod);
    query.set('page', String(params.page));
    query.set('pageSize', String(params.pageSize));

    const res = await apiClient.get<InvoiceListResponse>(`/invoices?${query.toString()}`);
    return res.data;
  },

  async getInvoiceDetail(invoiceId: string): Promise<InvoiceDetail> {
    const res = await apiClient.get<InvoiceDetail>(`/invoices/${encodeURIComponent(invoiceId)}`);
    return res.data;
  },

  async payInvoice(invoiceId: string, paymentMethod?: PaymentMethod): Promise<InvoiceDetail> {
    const res = await apiClient.patch<InvoiceDetail>(
      `/invoices/${encodeURIComponent(invoiceId)}/pay`,
      paymentMethod ? { paymentMethod } : {},
    );
    return res.data;
  },

  async cancelInvoice(
    invoiceId: string,
    reason: string,
    restockProducts: boolean,
  ): Promise<InvoiceDetail> {
    const res = await apiClient.patch<InvoiceDetail>(
      `/invoices/${encodeURIComponent(invoiceId)}/cancel`,
      { reason, restockProducts },
    );
    return res.data;
  },
};
