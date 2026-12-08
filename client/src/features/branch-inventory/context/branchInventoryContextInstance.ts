import { createContext, useContext } from 'react';
import type {
  BranchStockItem,
  BranchStockListResponse,
  InventorySummary,
  StockTransfer,
  TransferListResponse,
} from '../types';

export type InventoryTab = 'stock' | 'transfers';

export interface BranchInventoryContextValue {
  activeTab: InventoryTab;
  setActiveTab: (tab: InventoryTab) => void;

  summary: InventorySummary | null;
  summaryLoading: boolean;
  summaryError: string | null;

  stock: BranchStockListResponse | null;
  stockLoading: boolean;
  stockError: string | null;
  search: string;
  stockStatus: string;
  sort: string;
  stockPage: number;
  pageSize: number;
  setSearch: (v: string) => void;
  setStockStatus: (v: string) => void;
  setSort: (v: string) => void;
  setStockPage: (p: number) => void;
  resetStockFilters: () => void;

  transfers: TransferListResponse | null;
  transfersLoading: boolean;
  transfersError: string | null;
  transferStatus: string;
  transferPage: number;
  setTransferStatus: (v: string) => void;
  setTransferPage: (p: number) => void;

  selectedStockItem: BranchStockItem | null;
  setSelectedStockItem: (item: BranchStockItem | null) => void;
  selectedTransfer: StockTransfer | null;
  setSelectedTransfer: (transfer: StockTransfer | null) => void;
  createModalOpen: boolean;
  setCreateModalOpen: (open: boolean) => void;

  actionLoading: boolean;
  actionError: string | null;
  clearActionError: () => void;

  updateThreshold: (productId: string, threshold: number) => Promise<boolean>;
  createTransfer: (
    toBranchId: string,
    items: Array<{ productId: string; quantity: number }>,
  ) => Promise<boolean>;
  dispatchTransfer: (transferId: string) => Promise<boolean>;
  receiveTransfer: (transferId: string) => Promise<boolean>;
  cancelTransfer: (transferId: string, returnedToSource: boolean) => Promise<boolean>;
  refreshAll: () => void;
}

export const BranchInventoryContext = createContext<BranchInventoryContextValue | null>(null);

export function useBranchInventory(): BranchInventoryContextValue {
  const ctx = useContext(BranchInventoryContext);
  if (!ctx) {
    throw new Error('useBranchInventory must be used within BranchInventoryProvider');
  }
  return ctx;
}
