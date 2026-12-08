import { useCallback, useEffect, useState } from 'react';
import { ApiClientError } from '../../types/api.types';
import { dashboardCopy } from './dashboard.copy';
import { dashboardApi } from './dashboard.api';
import type { BranchDashboard } from './dashboard.types';

interface DashboardState {
  requestKey: string | null;
  data: BranchDashboard | null;
  error: string | null;
}

export function useBranchDashboard(date: string, occupancyDate: string, revenueFrom: string, revenueTo: string) {
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [state, setState] = useState<DashboardState>({
    requestKey: null,
    data: null,
    error: null,
  });
  const requestKey = `${date}:${occupancyDate}:${revenueFrom}:${revenueTo}:${refreshVersion}`;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    dashboardApi
      .getBranchOverview({ date, occupancyDate, revenueFrom, revenueTo }, controller.signal)
      .then((data) => {
        if (active) setState({ requestKey, data, error: null });
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof ApiClientError ? error.message : dashboardCopy.requestFailed;
        setState({ requestKey, data: null, error: message });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [date, occupancyDate, revenueFrom, revenueTo, requestKey]);

  const retry = useCallback(() => {
    setRefreshVersion((version) => version + 1);
  }, []);

  const currentRequest = state.requestKey === requestKey;
  return {
    data: currentRequest ? state.data : null,
    error: currentRequest ? state.error : null,
    isLoading: !currentRequest,
    retry,
  };
}
