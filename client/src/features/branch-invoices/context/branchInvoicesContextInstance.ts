import { createContext, useContext } from 'react';
import type { InvoiceDetail, InvoiceListResponse, PaymentMethod } from '../types';

export interface BranchInvoicesContextValue {
  data: InvoiceListResponse | null;
  loading: boolean;
  error: string | null;

  search: string;
  from: string;
  to: string;
  status: string;
  channel: string;
  paymentMethod: string;
  page: number;
  pageSize: number;

  setSearch: (v: string) => void;
  setFrom: (v: string) => void;
  setTo: (v: string) => void;
  setStatus: (v: string) => void;
  setChannel: (v: string) => void;
  setPaymentMethod: (v: string) => void;
  setPage: (p: number) => void;
  resetFilters: () => void;
  refresh: () => void;

  selectedInvoiceId: string | null;
  detail: InvoiceDetail | null;
  detailLoading: boolean;
  detailError: string | null;
  actionLoading: boolean;
  actionError: string | null;
  openDetail: (invoiceId: string) => void;
  closeDetail: () => void;
  payInvoice: (invoiceId: string, method?: PaymentMethod) => Promise<boolean>;
  cancelInvoice: (invoiceId: string, reason: string, restock: boolean) => Promise<boolean>;
}

export const BranchInvoicesContext = createContext<BranchInvoicesContextValue | null>(null);

export function useBranchInvoices(): BranchInvoicesContextValue {
  const ctx = useContext(BranchInvoicesContext);
  if (!ctx) {
    throw new Error('useBranchInvoices must be used within BranchInvoicesProvider');
  }
  return ctx;
}
