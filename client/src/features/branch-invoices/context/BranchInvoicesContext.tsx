import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { branchInvoicesApi } from '../services/branchInvoicesApi';
import type { InvoiceDetail, InvoiceListResponse, PaymentMethod } from '../types';
import {
  BranchInvoicesContext,
  type BranchInvoicesContextValue,
} from './branchInvoicesContextInstance';

function getDefaultRange(): { from: string; to: string } {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return { from: `${yyyy}-${mm}-01`, to: `${yyyy}-${mm}-${dd}` };
}

export function BranchInvoicesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const branchId = user?.branchId;
  const defaultRange = useMemo(() => getDefaultRange(), []);

  const [data, setData] = useState<InvoiceListResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const [search, setSearchState] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [from, setFromState] = useState<string>(defaultRange.from);
  const [to, setToState] = useState<string>(defaultRange.to);
  const [status, setStatusState] = useState<string>('all');
  const [channel, setChannelState] = useState<string>('all');
  const [paymentMethod, setPaymentMethodState] = useState<string>('all');
  const [page, setPageState] = useState<number>(1);
  const pageSize = 8;

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [detail, setDetail] = useState<InvoiceDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!from || !to || from > to) return;
    let cancelled = false;

    branchInvoicesApi
      .listInvoices({
        branchId,
        search: debouncedSearch,
        from,
        to,
        status,
        channel,
        paymentMethod,
        page,
        pageSize,
      })
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không thể tải danh sách hóa đơn.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [branchId, debouncedSearch, from, to, status, channel, paymentMethod, page, pageSize, reloadTick]);

  useEffect(() => {
    if (!selectedInvoiceId) return;
    let cancelled = false;

    branchInvoicesApi
      .getInvoiceDetail(selectedInvoiceId)
      .then((res) => {
        if (!cancelled) {
          setDetail(res);
          setDetailError(null);
          setDetailLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setDetailError(err instanceof Error ? err.message : 'Không thể tải chi tiết hóa đơn.');
          setDetailLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedInvoiceId]);

  const setSearch = useCallback((v: string) => {
    setLoading(true);
    setSearchState(v);
    setPageState(1);
  }, []);

  const setFrom = useCallback((v: string) => {
    setLoading(true);
    setFromState(v);
    setPageState(1);
  }, []);

  const setTo = useCallback((v: string) => {
    setLoading(true);
    setToState(v);
    setPageState(1);
  }, []);

  const setStatus = useCallback((v: string) => {
    setLoading(true);
    setStatusState(v);
    setPageState(1);
  }, []);

  const setChannel = useCallback((v: string) => {
    setLoading(true);
    setChannelState(v);
    setPageState(1);
  }, []);

  const setPaymentMethod = useCallback((v: string) => {
    setLoading(true);
    setPaymentMethodState(v);
    setPageState(1);
  }, []);

  const setPage = useCallback((p: number) => {
    setLoading(true);
    setPageState(p);
  }, []);

  const resetFilters = useCallback(() => {
    setLoading(true);
    setSearchState('');
    setFromState(defaultRange.from);
    setToState(defaultRange.to);
    setStatusState('all');
    setChannelState('all');
    setPaymentMethodState('all');
    setPageState(1);
  }, [defaultRange.from, defaultRange.to]);

  const refresh = useCallback(() => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  const openDetail = useCallback((invoiceId: string) => {
    setActionError(null);
    setDetailError(null);
    setDetailLoading(true);
    setSelectedInvoiceId(invoiceId);
  }, []);

  const closeDetail = useCallback(() => {
    setSelectedInvoiceId(null);
    setDetail(null);
    setDetailError(null);
    setActionError(null);
  }, []);

  const payInvoice = useCallback(
    async (invoiceId: string, method?: PaymentMethod): Promise<boolean> => {
      setActionLoading(true);
      setActionError(null);
      try {
        const updated = await branchInvoicesApi.payInvoice(invoiceId, method);
        setDetail(updated);
        refresh();
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể xác nhận thanh toán.');
        return false;
      } finally {
        setActionLoading(false);
      }
    },
    [refresh],
  );

  const cancelInvoice = useCallback(
    async (invoiceId: string, reason: string, restock: boolean): Promise<boolean> => {
      setActionLoading(true);
      setActionError(null);
      try {
        const updated = await branchInvoicesApi.cancelInvoice(invoiceId, reason, restock);
        setDetail(updated);
        refresh();
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể hủy hóa đơn.');
        return false;
      } finally {
        setActionLoading(false);
      }
    },
    [refresh],
  );

  const value = useMemo<BranchInvoicesContextValue>(
    () => ({
      data,
      loading,
      error,
      search,
      from,
      to,
      status,
      channel,
      paymentMethod,
      page,
      pageSize,
      setSearch,
      setFrom,
      setTo,
      setStatus,
      setChannel,
      setPaymentMethod,
      setPage,
      resetFilters,
      refresh,
      selectedInvoiceId,
      detail,
      detailLoading,
      detailError,
      actionLoading,
      actionError,
      openDetail,
      closeDetail,
      payInvoice,
      cancelInvoice,
    }),
    [
      data,
      loading,
      error,
      search,
      from,
      to,
      status,
      channel,
      paymentMethod,
      page,
      pageSize,
      setSearch,
      setFrom,
      setTo,
      setStatus,
      setChannel,
      setPaymentMethod,
      setPage,
      resetFilters,
      refresh,
      selectedInvoiceId,
      detail,
      detailLoading,
      detailError,
      actionLoading,
      actionError,
      openDetail,
      closeDetail,
      payInvoice,
      cancelInvoice,
    ],
  );

  return (
    <BranchInvoicesContext.Provider value={value}>
      {children}
    </BranchInvoicesContext.Provider>
  );
}
