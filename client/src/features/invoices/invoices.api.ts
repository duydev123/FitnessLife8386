import { apiClient } from '../../services/apiClient';
import type { InvoiceDetail, InvoiceSummary } from './invoices.types';

export const invoicesApi = {
  async list(signal?: AbortSignal): Promise<InvoiceSummary[]> {
    const response = await apiClient.get<InvoiceSummary[]>('/invoices', { signal });
    return response.data;
  },

  async get(invoiceId: string, signal?: AbortSignal): Promise<InvoiceDetail> {
    const response = await apiClient.get<InvoiceDetail>(
      `/invoices/${encodeURIComponent(invoiceId)}`,
      { signal },
    );
    return response.data;
  },

  async cancel(invoiceId: string, reason: string): Promise<void> {
    await apiClient.patch(`/invoices/${encodeURIComponent(invoiceId)}/cancel`, { reason });
  },
};
