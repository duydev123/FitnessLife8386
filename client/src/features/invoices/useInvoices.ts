import { useCallback, useEffect, useState } from 'react';
import { ApiClientError } from '../../types/api.types';
import { invoicesApi } from './invoices.api';
import type { InvoiceSummary } from './invoices.types';

export function useInvoices() {
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [state, setState] = useState<{
    data: InvoiceSummary[] | null;
    error: string | null;
    loadedVersion: number;
  }>({ data: null, error: null, loadedVersion: -1 });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    invoicesApi
      .list(controller.signal)
      .then((data) => {
        if (active) setState({ data, error: null, loadedVersion: refreshVersion });
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof ApiClientError ? error.message : 'Không thể tải danh sách hóa đơn.';
        setState({ data: null, error: message, loadedVersion: refreshVersion });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshVersion]);

  const retry = useCallback(() => setRefreshVersion((version) => version + 1), []);
  const isLoading = state.loadedVersion !== refreshVersion;
  return {
    data: isLoading ? null : state.data,
    error: isLoading ? null : state.error,
    isLoading,
    retry,
  };
}
