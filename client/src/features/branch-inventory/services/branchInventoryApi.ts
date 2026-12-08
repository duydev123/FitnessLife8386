import { apiClient } from '../../../services/apiClient';
import type {
  BranchStockListResponse,
  InventorySummary,
  TransferListResponse,
} from '../types';

export const branchInventoryApi = {
  async getSummary(branchId?: string): Promise<InventorySummary> {
    const q = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
    const res = await apiClient.get<InventorySummary>(`/inventory/summary${q}`);
    return res.data;
  },

  async listStock(params: {
    branchId?: string;
    search?: string;
    status: string;
    sort: string;
    page: number;
    pageSize: number;
  }): Promise<BranchStockListResponse> {
    const query = new URLSearchParams();
    if (params.branchId) query.set('branchId', params.branchId);
    if (params.search && params.search.trim().length > 0) query.set('search', params.search.trim());
    query.set('status', params.status);
    query.set('sort', params.sort);
    query.set('page', String(params.page));
    query.set('pageSize', String(params.pageSize));
    const res = await apiClient.get<BranchStockListResponse>(`/inventory/stock?${query.toString()}`);
    return res.data;
  },

  async updateThreshold(productId: string, warningThreshold: number, branchId?: string): Promise<void> {
    await apiClient.patch(`/inventory/stock/${encodeURIComponent(productId)}/threshold`, {
      branchId,
      warningThreshold,
    });
  },

  async listTransfers(params: {
    branchId?: string;
    status: string;
    page: number;
    pageSize: number;
  }): Promise<TransferListResponse> {
    const query = new URLSearchParams();
    if (params.branchId) query.set('branchId', params.branchId);
    query.set('status', params.status);
    query.set('page', String(params.page));
    query.set('pageSize', String(params.pageSize));
    const res = await apiClient.get<TransferListResponse>(`/inventory/transfers?${query.toString()}`);
    return res.data;
  },

  async createTransfer(payload: {
    fromBranchId?: string;
    toBranchId: string;
    items: Array<{ productId: string; quantity: number }>;
  }): Promise<{ transferId: string }> {
    const res = await apiClient.post<{ transferId: string }>('/inventory/transfers', payload);
    return res.data;
  },

  async dispatchTransfer(transferId: string): Promise<void> {
    await apiClient.patch(`/inventory/transfers/${encodeURIComponent(transferId)}/dispatch`, {});
  },

  async receiveTransfer(transferId: string): Promise<void> {
    await apiClient.patch(`/inventory/transfers/${encodeURIComponent(transferId)}/receive`, {});
  },

  async cancelTransfer(transferId: string, returnedToSource: boolean): Promise<void> {
    await apiClient.patch(`/inventory/transfers/${encodeURIComponent(transferId)}/cancel`, {
      returnedToSource,
    });
  },
};
