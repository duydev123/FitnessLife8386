import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { frontDeskApi } from '../services/frontDeskApi';
import type { MemberDetail, MembersListResponse } from '../types';
import {
  FrontDeskMembersContext,
  type FrontDeskMembersContextValue,
} from './frontDeskMembersContextInstance';

export function FrontDeskMembersProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<MembersListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [search, setSearchState] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [tier, setTierState] = useState('all');
  const [packageStatus, setPackageStatusState] = useState('all');
  const [registeredRange, setRegisteredRangeState] = useState('all');
  const [page, setPageState] = useState(1);
  const pageSize = 6;

  const [registerModalOpen, setRegisterModalOpen] = useState(false);

  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [detail, setDetail] = useState<MemberDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search), 280);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    frontDeskApi
      .listMembers({
        search: debouncedSearch,
        tier,
        packageStatus,
        registeredRange,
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
          setError(err instanceof Error ? err.message : 'Không thể tải danh sách hội viên.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, tier, packageStatus, registeredRange, page, pageSize, reloadTick]);

  useEffect(() => {
    if (!selectedMemberId) return;
    let cancelled = false;
    frontDeskApi
      .getMemberDetail(selectedMemberId)
      .then((res) => {
        if (!cancelled) {
          setDetail(res);
          setDetailError(null);
          setDetailLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setDetailError(err instanceof Error ? err.message : 'Không thể tải hồ sơ hội viên.');
          setDetailLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedMemberId]);

  const refresh = useCallback(() => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  const setSearch = useCallback((v: string) => {
    setLoading(true);
    setSearchState(v);
    setPageState(1);
  }, []);

  const setTier = useCallback((v: string) => {
    setLoading(true);
    setTierState(v);
    setPageState(1);
  }, []);

  const setPackageStatus = useCallback((v: string) => {
    setLoading(true);
    setPackageStatusState(v);
    setPageState(1);
  }, []);

  const setRegisteredRange = useCallback((v: string) => {
    setLoading(true);
    setRegisteredRangeState(v);
    setPageState(1);
  }, []);

  const setPage = useCallback((p: number) => {
    setLoading(true);
    setPageState(p);
  }, []);

  const resetFilters = useCallback(() => {
    setLoading(true);
    setSearchState('');
    setTierState('all');
    setPackageStatusState('all');
    setRegisteredRangeState('all');
    setPageState(1);
  }, []);

  const openDetail = useCallback((memberId: string) => {
    setSaveError(null);
    setDetailError(null);
    setDetailLoading(true);
    setSelectedMemberId(memberId);
  }, []);

  const closeDetail = useCallback(() => {
    setSelectedMemberId(null);
    setDetail(null);
    setDetailError(null);
    setSaveError(null);
  }, []);

  const clearSaveError = useCallback(() => setSaveError(null), []);

  const createMember = useCallback(
    async (payload: {
      fullName: string;
      phone: string;
      email: string;
      nationalId: string;
      gender: 'Nam' | 'Nữ';
      birthDate: string;
    }): Promise<MemberDetail | null> => {
      setSaving(true);
      setSaveError(null);
      try {
        const created = await frontDeskApi.createMember(payload);
        setRegisterModalOpen(false);
        refresh();
        return created;
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : 'Không thể đăng ký hội viên mới.');
        return null;
      } finally {
        setSaving(false);
      }
    },
    [refresh],
  );

  const updateMember = useCallback(
    async (
      memberId: string,
      payload: {
        fullName?: string;
        phone?: string;
        email?: string;
        gender?: 'Nam' | 'Nữ';
        birthDate?: string;
      },
    ): Promise<boolean> => {
      setSaving(true);
      setSaveError(null);
      try {
        const updated = await frontDeskApi.updateMember(memberId, payload);
        setDetail(updated);
        refresh();
        return true;
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : 'Không thể cập nhật thông tin hội viên.');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [refresh],
  );

  const value = useMemo<FrontDeskMembersContextValue>(
    () => ({
      data,
      loading,
      error,
      search,
      tier,
      packageStatus,
      registeredRange,
      page,
      pageSize,
      setSearch,
      setTier,
      setPackageStatus,
      setRegisteredRange,
      setPage,
      resetFilters,
      refresh,
      registerModalOpen,
      setRegisterModalOpen,
      selectedMemberId,
      detail,
      detailLoading,
      detailError,
      openDetail,
      closeDetail,
      saving,
      saveError,
      clearSaveError,
      createMember,
      updateMember,
    }),
    [
      data,
      loading,
      error,
      search,
      tier,
      packageStatus,
      registeredRange,
      page,
      pageSize,
      setSearch,
      setTier,
      setPackageStatus,
      setRegisteredRange,
      setPage,
      resetFilters,
      refresh,
      registerModalOpen,
      selectedMemberId,
      detail,
      detailLoading,
      detailError,
      openDetail,
      closeDetail,
      saving,
      saveError,
      clearSaveError,
      createMember,
      updateMember,
    ],
  );

  return (
    <FrontDeskMembersContext.Provider value={value}>
      {children}
    </FrontDeskMembersContext.Provider>
  );
}
