import { apiClient } from '../../services/apiClient';
import type {
  BranchOption,
  InventoryStock,
  InventoryTransfer,
  TransferItemInput,
} from './inventory.types';

export const inventoryApi = {
  async getStock(signal?: AbortSignal): Promise<InventoryStock[]> {
    const response = await apiClient.get<InventoryStock[]>('/inventory/stock', { signal });
    return response.data;
  },

  async getBranches(signal?: AbortSignal): Promise<BranchOption[]> {
    const response = await apiClient.get<BranchOption[]>('/inventory/branches', { signal });
    return response.data;
  },

  async getTransfers(signal?: AbortSignal): Promise<InventoryTransfer[]> {
    const response = await apiClient.get<InventoryTransfer[]>('/inventory/transfers', { signal });
    return response.data;
  },

  async createTransfer(
    fromBranchId: string,
    toBranchId: string,
    items: TransferItemInput[],
  ): Promise<void> {
    await apiClient.post('/inventory/transfers', { fromBranchId, toBranchId, items });
  },

  async reviewTransfer(transferId: string, action: 'APPROVE' | 'REJECT'): Promise<void> {
    await apiClient.post(
      `/inventory/transfers/${encodeURIComponent(transferId)}/review`,
      { action },
    );
  },
};
