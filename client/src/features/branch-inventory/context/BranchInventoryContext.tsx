import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { branchInventoryApi } from '../services/branchInventoryApi';
import type {
  BranchStockItem,
  BranchStockListResponse,
  InventorySummary,
  StockTransfer,
  TransferListResponse,
} from '../types';
import {
  BranchInventoryContext,
  type BranchInventoryContextValue,
  type InventoryTab,
} from './branchInventoryContextInstance';

export function BranchInventoryProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const branchId = user?.branchId;

  const [activeTab, setActiveTab] = useState<InventoryTab>('stock');
  const [reloadTick, setReloadTick] = useState(0);

  const [summary, setSummary] = useState<InventorySummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [stock, setStock] = useState<BranchStockListResponse | null>(null);
  const [stockLoading, setStockLoading] = useState(true);
  const [stockError, setStockError] = useState<string | null>(null);
  const [search, setSearchState] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [stockStatus, setStockStatusState] = useState('all');
  const [sort, setSortState] = useState('default');
  const [stockPage, setStockPageState] = useState(1);
  const pageSize = 8;

  const [transfers, setTransfers] = useState<TransferListResponse | null>(null);
  const [transfersLoading, setTransfersLoading] = useState(true);
  const [transfersError, setTransfersError] = useState<string | null>(null);
  const [transferStatus, setTransferStatusState] = useState('all');
  const [transferPage, setTransferPageState] = useState(1);

  const [selectedStockItem, setSelectedStockItem] = useState<BranchStockItem | null>(null);
  const [selectedTransfer, setSelectedTransfer] = useState<StockTransfer | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    branchInventoryApi
      .getSummary(branchId)
      .then((res) => {
        if (!cancelled) {
          setSummary(res);
          setSummaryError(null);
          setSummaryLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setSummaryError(err instanceof Error ? err.message : 'Không thể tải tổng quan kho.');
          setSummaryLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [branchId, reloadTick]);

  useEffect(() => {
    let cancelled = false;
    branchInventoryApi
      .listStock({
        branchId,
        search: debouncedSearch,
        status: stockStatus,
        sort,
        page: stockPage,
        pageSize,
      })
      .then((res) => {
        if (!cancelled) {
          setStock(res);
          setStockError(null);
          setStockLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setStockError(err instanceof Error ? err.message : 'Không thể tải danh mục tồn kho.');
          setStockLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [branchId, debouncedSearch, stockStatus, sort, stockPage, pageSize, reloadTick]);

  useEffect(() => {
    let cancelled = false;
    branchInventoryApi
      .listTransfers({
        branchId,
        status: transferStatus,
        page: transferPage,
        pageSize,
      })
      .then((res) => {
        if (!cancelled) {
          setTransfers(res);
          setTransfersError(null);
          setTransfersLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setTransfersError(err instanceof Error ? err.message : 'Không thể tải danh sách phiếu chuyển kho.');
          setTransfersLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [branchId, transferStatus, transferPage, pageSize, reloadTick]);

  const refreshAll = useCallback(() => {
    setSummaryLoading(true);
    setStockLoading(true);
    setTransfersLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  const setSearch = useCallback((v: string) => {
    setStockLoading(true);
    setSearchState(v);
    setStockPageState(1);
  }, []);

  const setStockStatus = useCallback((v: string) => {
    setStockLoading(true);
    setStockStatusState(v);
    setStockPageState(1);
  }, []);

  const setSort = useCallback((v: string) => {
    setStockLoading(true);
    setSortState(v);
    setStockPageState(1);
  }, []);

  const setStockPage = useCallback((p: number) => {
    setStockLoading(true);
    setStockPageState(p);
  }, []);

  const resetStockFilters = useCallback(() => {
    setStockLoading(true);
    setSearchState('');
    setStockStatusState('all');
    setSortState('default');
    setStockPageState(1);
  }, []);

  const setTransferStatus = useCallback((v: string) => {
    setTransfersLoading(true);
    setTransferStatusState(v);
    setTransferPageState(1);
  }, []);

  const setTransferPage = useCallback((p: number) => {
    setTransfersLoading(true);
    setTransferPageState(p);
  }, []);

  const clearActionError = useCallback(() => setActionError(null), []);

  const updateThreshold = useCallback(
    async (productId: string, threshold: number): Promise<boolean> => {
      setActionLoading(true);
      setActionError(null);
      try {
        await branchInventoryApi.updateThreshold(productId, threshold, branchId);
        refreshAll();
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể cập nhật ngưỡng cảnh báo.');
        return false;
      } finally {
        setActionLoading(false);
      }
    },
    [branchId, refreshAll],
  );

  const createTransfer = useCallback(
    async (
      toBranchId: string,
      items: Array<{ productId: string; quantity: number }>,
    ): Promise<boolean> => {
      setActionLoading(true);
      setActionError(null);
      try {
        await branchInventoryApi.createTransfer({ fromBranchId: branchId, toBranchId, items });
        setCreateModalOpen(false);
        setActiveTab('transfers');
        refreshAll();
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể lập phiếu chuyển kho.');
        return false;
      } finally {
        setActionLoading(false);
      }
    },
    [branchId, refreshAll],
  );

  const dispatchTransfer = useCallback(
    async (transferId: string): Promise<boolean> => {
      setActionLoading(true);
      setActionError(null);
      try {
        await branchInventoryApi.dispatchTransfer(transferId);
        setSelectedTransfer(null);
        refreshAll();
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể xuất kho phiếu này.');
        return false;
      } finally {
        setActionLoading(false);
      }
    },
    [refreshAll],
  );

  const receiveTransfer = useCallback(
    async (transferId: string): Promise<boolean> => {
      setActionLoading(true);
      setActionError(null);
      try {
        await branchInventoryApi.receiveTransfer(transferId);
        setSelectedTransfer(null);
        refreshAll();
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể xác nhận nhập kho.');
        return false;
      } finally {
        setActionLoading(false);
      }
    },
    [refreshAll],
  );

  const cancelTransfer = useCallback(
    async (transferId: string, returnedToSource: boolean): Promise<boolean> => {
      setActionLoading(true);
      setActionError(null);
      try {
        await branchInventoryApi.cancelTransfer(transferId, returnedToSource);
        setSelectedTransfer(null);
        refreshAll();
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể hủy phiếu chuyển kho.');
        return false;
      } finally {
        setActionLoading(false);
      }
    },
    [refreshAll],
  );

  const value = useMemo<BranchInventoryContextValue>(
    () => ({
      activeTab,
      setActiveTab,
      summary,
      summaryLoading,
      summaryError,
      stock,
      stockLoading,
      stockError,
      search,
      stockStatus,
      sort,
      stockPage,
      pageSize,
      setSearch,
      setStockStatus,
      setSort,
      setStockPage,
      resetStockFilters,
      transfers,
      transfersLoading,
      transfersError,
      transferStatus,
      transferPage,
      setTransferStatus,
      setTransferPage,
      selectedStockItem,
      setSelectedStockItem,
      selectedTransfer,
      setSelectedTransfer,
      createModalOpen,
      setCreateModalOpen,
      actionLoading,
      actionError,
      clearActionError,
      updateThreshold,
      createTransfer,
      dispatchTransfer,
      receiveTransfer,
      cancelTransfer,
      refreshAll,
    }),
    [
      activeTab,
      summary,
      summaryLoading,
      summaryError,
      stock,
      stockLoading,
      stockError,
      search,
      stockStatus,
      sort,
      stockPage,
      pageSize,
      setSearch,
      setStockStatus,
      setSort,
      setStockPage,
      resetStockFilters,
      transfers,
      transfersLoading,
      transfersError,
      transferStatus,
      transferPage,
      setTransferStatus,
      setTransferPage,
      selectedStockItem,
      selectedTransfer,
      createModalOpen,
      actionLoading,
      actionError,
      clearActionError,
      updateThreshold,
      createTransfer,
      dispatchTransfer,
      receiveTransfer,
      cancelTransfer,
      refreshAll,
    ],
  );

  return (
    <BranchInventoryContext.Provider value={value}>
      {children}
    </BranchInventoryContext.Provider>
  );
}
