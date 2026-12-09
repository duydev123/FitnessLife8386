import { useCallback, useEffect, useState } from 'react';
import { ApiClientError } from '../../types/api.types';
import { inventoryApi } from './inventory.api';
import type { BranchOption, InventoryStock, InventoryTransfer } from './inventory.types';

export function useInventory() {
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [state, setState] = useState<{
    stock: InventoryStock[] | null;
    branches: BranchOption[] | null;
    transfers: InventoryTransfer[] | null;
    error: string | null;
    loadedVersion: number;
  }>({
    stock: null,
    branches: null,
    transfers: null,
    error: null,
    loadedVersion: -1,
  });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    Promise.all([
      inventoryApi.getStock(controller.signal),
      inventoryApi.getBranches(controller.signal),
      inventoryApi.getTransfers(controller.signal),
    ])
      .then(([stock, branches, transfers]) => {
        if (active) setState({ stock, branches, transfers, error: null, loadedVersion: refreshVersion });
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof ApiClientError ? error.message : 'Không thể tải dữ liệu kho.';
        setState({ stock: null, branches: null, transfers: null, error: message, loadedVersion: refreshVersion });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshVersion]);

  const retry = useCallback(() => setRefreshVersion((version) => version + 1), []);
  const isLoading = state.loadedVersion !== refreshVersion;
  return {
    stock: isLoading ? null : state.stock,
    branches: isLoading ? null : state.branches,
    transfers: isLoading ? null : state.transfers,
    error: isLoading ? null : state.error,
    isLoading,
    retry,
  };
}
