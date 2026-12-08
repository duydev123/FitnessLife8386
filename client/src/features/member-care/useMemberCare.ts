import { useCallback, useEffect, useState } from 'react';
import { ApiClientError } from '../../types/api.types';
import { memberCareApi } from './memberCare.api';
import type { BranchService, MemberCareLists, TrainerReport } from './memberCare.types';

export function useMemberCare(expiringWithinDays: number, inactiveDays: number, month: string) {
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [state, setState] = useState<{
    lists: MemberCareLists | null;
    services: BranchService[] | null;
    report: TrainerReport | null;
    error: string | null;
    loadedKey: string | null;
  }>({ lists: null, services: null, report: null, error: null, loadedKey: null });
  const requestKey = `${expiringWithinDays}:${inactiveDays}:${month}:${refreshVersion}`;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    Promise.all([
      memberCareApi.getLists(expiringWithinDays, inactiveDays, controller.signal),
      memberCareApi.getServices(controller.signal),
      memberCareApi.getTrainerReport(month, controller.signal),
    ])
      .then(([lists, services, report]) => {
        if (active) setState({ lists, services, report, error: null, loadedKey: requestKey });
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof ApiClientError ? error.message : 'Không thể tải dữ liệu chăm sóc hội viên.';
        setState({ lists: null, services: null, report: null, error: message, loadedKey: requestKey });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [expiringWithinDays, inactiveDays, month, requestKey]);

  const retry = useCallback(() => setRefreshVersion((version) => version + 1), []);
  const isLoading = state.loadedKey !== requestKey;
  return {
    lists: isLoading ? null : state.lists,
    services: isLoading ? null : state.services,
    report: isLoading ? null : state.report,
    error: isLoading ? null : state.error,
    isLoading,
    retry,
  };
}
