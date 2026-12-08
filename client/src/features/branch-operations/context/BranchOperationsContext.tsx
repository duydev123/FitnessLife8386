import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { branchOperationsApi } from '../services/branchOperationsApi';
import type {
  BranchOperationsSummary,
  BranchServiceItem,
  BranchServiceStatus,
  MemberCareListResponse,
  MemberCareRow,
  TrainerPerformanceRow,
  TrainerWorkHistoryItem,
} from '../types';
import {
  BranchOperationsContext,
  type BranchOperationsContextValue,
  type MemberCareSubTab,
  type OperationsMainTab,
} from './branchOperationsContextInstance';

export function BranchOperationsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const branchId = user?.branchId;

  const [mainTab, setMainTab] = useState<OperationsMainTab>('member_care');
  const [careSubTab, setCareSubTabState] = useState<MemberCareSubTab>('expiring');
  const [reloadTick, setReloadTick] = useState(0);

  const [summary, setSummary] = useState<BranchOperationsSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [members, setMembers] = useState<MemberCareListResponse | null>(null);
  const [membersLoading, setMembersLoading] = useState(true);
  const [membersError, setMembersError] = useState<string | null>(null);
  const [search, setSearchState] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [expiringDays, setExpiringDaysState] = useState(30);
  const [inactiveDays, setInactiveDaysState] = useState(14);
  const [page, setPageState] = useState(1);
  const pageSize = 6;

  const [services, setServices] = useState<BranchServiceItem[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState<string | null>(null);
  const [togglingPackageId, setTogglingPackageId] = useState<string | null>(null);

  const [trainers, setTrainers] = useState<TrainerPerformanceRow[]>([]);
  const [trainersLoading, setTrainersLoading] = useState(true);
  const [trainersError, setTrainersError] = useState<string | null>(null);
  const [trainerMonth, setTrainerMonth] = useState<number>(() => new Date().getMonth() + 1);
  const [trainerYear, setTrainerYear] = useState<number>(() => new Date().getFullYear());

  const [selectedTrainer, setSelectedTrainer] = useState<TrainerPerformanceRow | null>(null);
  const [trainerHistory, setTrainerHistory] = useState<TrainerWorkHistoryItem[]>([]);
  const [trainerHistoryLoading, setTrainerHistoryLoading] = useState(false);

  const [selectedMember, setSelectedMember] = useState<MemberCareRow | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    branchOperationsApi
      .getSummary({ branchId, expiringDays, inactiveDays })
      .then((res) => {
        if (!cancelled) {
          setSummary(res);
          setSummaryError(null);
          setSummaryLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setSummaryError(err instanceof Error ? err.message : 'Không thể tải tổng quan vận hành.');
          setSummaryLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [branchId, expiringDays, inactiveDays, reloadTick]);

  useEffect(() => {
    let cancelled = false;
    const req =
      careSubTab === 'expiring'
        ? branchOperationsApi.listExpiringMembers({
            branchId,
            search: debouncedSearch,
            days: expiringDays,
            page,
            pageSize,
          })
        : branchOperationsApi.listInactiveMembers({
            branchId,
            search: debouncedSearch,
            inactiveDays,
            page,
            pageSize,
          });

    req
      .then((res) => {
        if (!cancelled) {
          setMembers(res);
          setMembersError(null);
          setMembersLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setMembersError(err instanceof Error ? err.message : 'Không thể tải danh sách hội viên.');
          setMembersLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [branchId, careSubTab, debouncedSearch, expiringDays, inactiveDays, page, pageSize, reloadTick]);

  useEffect(() => {
    let cancelled = false;
    branchOperationsApi
      .listServices(branchId)
      .then((res) => {
        if (!cancelled) {
          setServices(res);
          setServicesError(null);
          setServicesLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setServicesError(err instanceof Error ? err.message : 'Không thể tải trạng thái dịch vụ.');
          setServicesLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [branchId, reloadTick]);

  useEffect(() => {
    let cancelled = false;
    branchOperationsApi
      .listTrainers({ branchId, month: trainerMonth, year: trainerYear })
      .then((res) => {
        if (!cancelled) {
          setTrainers(res);
          setTrainersError(null);
          setTrainersLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setTrainersError(err instanceof Error ? err.message : 'Không thể tải hiệu suất HLV.');
          setTrainersLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [branchId, trainerMonth, trainerYear, reloadTick]);

  useEffect(() => {
    if (!selectedTrainer) return;
    let cancelled = false;
    branchOperationsApi
      .listTrainerWorkHistory(selectedTrainer.staffId)
      .then((res) => {
        if (!cancelled) {
          setTrainerHistory(res);
          setTrainerHistoryLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTrainerHistory([]);
          setTrainerHistoryLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedTrainer]);

  const refreshAll = useCallback(() => {
    setSummaryLoading(true);
    setMembersLoading(true);
    setServicesLoading(true);
    setTrainersLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  const setCareSubTab = useCallback((sub: MemberCareSubTab) => {
    setMembersLoading(true);
    setCareSubTabState(sub);
    setPageState(1);
  }, []);

  const setSearch = useCallback((v: string) => {
    setMembersLoading(true);
    setSearchState(v);
    setPageState(1);
  }, []);

  const setExpiringDays = useCallback((days: number) => {
    setSummaryLoading(true);
    setMembersLoading(true);
    setExpiringDaysState(days);
    setPageState(1);
  }, []);

  const setInactiveDays = useCallback((days: number) => {
    setSummaryLoading(true);
    setMembersLoading(true);
    setInactiveDaysState(days);
    setPageState(1);
  }, []);

  const setPage = useCallback((p: number) => {
    setMembersLoading(true);
    setPageState(p);
  }, []);

  const resetMemberFilters = useCallback(() => {
    setSummaryLoading(true);
    setMembersLoading(true);
    setSearchState('');
    setExpiringDaysState(30);
    setInactiveDaysState(14);
    setPageState(1);
  }, []);

  const toggleServiceStatus = useCallback(
    async (packageId: string, nextStatus: BranchServiceStatus) => {
      setTogglingPackageId(packageId);
      try {
        await branchOperationsApi.updateServiceStatus(packageId, nextStatus, branchId);
        refreshAll();
      } catch (err) {
        setServicesError(
          err instanceof Error ? err.message : 'Không thể cập nhật trạng thái dịch vụ.',
        );
      } finally {
        setTogglingPackageId(null);
      }
    },
    [branchId, refreshAll],
  );

  const goToPrevTrainerMonth = useCallback(() => {
    setTrainersLoading(true);
    if (trainerMonth === 1) {
      setTrainerMonth(12);
      setTrainerYear((y) => y - 1);
    } else {
      setTrainerMonth((m) => m - 1);
    }
  }, [trainerMonth]);

  const goToNextTrainerMonth = useCallback(() => {
    setTrainersLoading(true);
    if (trainerMonth === 12) {
      setTrainerMonth(1);
      setTrainerYear((y) => y + 1);
    } else {
      setTrainerMonth((m) => m + 1);
    }
  }, [trainerMonth]);

  const openTrainerHistory = useCallback((trainer: TrainerPerformanceRow) => {
    setTrainerHistoryLoading(true);
    setSelectedTrainer(trainer);
  }, []);

  const closeTrainerHistory = useCallback(() => {
    setSelectedTrainer(null);
    setTrainerHistory([]);
  }, []);

  const value = useMemo<BranchOperationsContextValue>(
    () => ({
      mainTab,
      setMainTab,
      careSubTab,
      setCareSubTab,
      summary,
      summaryLoading,
      summaryError,
      members,
      membersLoading,
      membersError,
      search,
      expiringDays,
      inactiveDays,
      page,
      pageSize,
      setSearch,
      setExpiringDays,
      setInactiveDays,
      setPage,
      resetMemberFilters,
      services,
      servicesLoading,
      servicesError,
      togglingPackageId,
      toggleServiceStatus,
      trainers,
      trainersLoading,
      trainersError,
      trainerMonth,
      trainerYear,
      goToPrevTrainerMonth,
      goToNextTrainerMonth,
      selectedTrainer,
      trainerHistory,
      trainerHistoryLoading,
      openTrainerHistory,
      closeTrainerHistory,
      selectedMember,
      setSelectedMember,
      refreshAll,
    }),
    [
      mainTab,
      careSubTab,
      setCareSubTab,
      summary,
      summaryLoading,
      summaryError,
      members,
      membersLoading,
      membersError,
      search,
      expiringDays,
      inactiveDays,
      page,
      pageSize,
      setSearch,
      setExpiringDays,
      setInactiveDays,
      setPage,
      resetMemberFilters,
      services,
      servicesLoading,
      servicesError,
      togglingPackageId,
      toggleServiceStatus,
      trainers,
      trainersLoading,
      trainersError,
      trainerMonth,
      trainerYear,
      goToPrevTrainerMonth,
      goToNextTrainerMonth,
      selectedTrainer,
      trainerHistory,
      trainerHistoryLoading,
      openTrainerHistory,
      closeTrainerHistory,
      selectedMember,
      refreshAll,
    ],
  );

  return (
    <BranchOperationsContext.Provider value={value}>
      {children}
    </BranchOperationsContext.Provider>
  );
}
