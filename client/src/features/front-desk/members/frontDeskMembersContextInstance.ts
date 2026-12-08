import { createContext, useContext } from 'react';
import type { MemberDetail, MembersListResponse } from '../types';

export interface FrontDeskMembersContextValue {
  data: MembersListResponse | null;
  loading: boolean;
  error: string | null;

  search: string;
  tier: string;
  packageStatus: string;
  registeredRange: string;
  page: number;
  pageSize: number;

  setSearch: (v: string) => void;
  setTier: (v: string) => void;
  setPackageStatus: (v: string) => void;
  setRegisteredRange: (v: string) => void;
  setPage: (p: number) => void;
  resetFilters: () => void;
  refresh: () => void;

  registerModalOpen: boolean;
  setRegisterModalOpen: (open: boolean) => void;

  selectedMemberId: string | null;
  detail: MemberDetail | null;
  detailLoading: boolean;
  detailError: string | null;
  openDetail: (memberId: string) => void;
  closeDetail: () => void;

  saving: boolean;
  saveError: string | null;
  clearSaveError: () => void;
  createMember: (payload: {
    fullName: string;
    phone: string;
    email: string;
    nationalId: string;
    gender: 'Nam' | 'Nữ';
    birthDate: string;
  }) => Promise<MemberDetail | null>;
  updateMember: (
    memberId: string,
    payload: {
      fullName?: string;
      phone?: string;
      email?: string;
      gender?: 'Nam' | 'Nữ';
      birthDate?: string;
    },
  ) => Promise<boolean>;
}

export const FrontDeskMembersContext = createContext<FrontDeskMembersContextValue | null>(null);

export function useFrontDeskMembers(): FrontDeskMembersContextValue {
  const ctx = useContext(FrontDeskMembersContext);
  if (!ctx) {
    throw new Error('useFrontDeskMembers must be used within FrontDeskMembersProvider');
  }
  return ctx;
}
