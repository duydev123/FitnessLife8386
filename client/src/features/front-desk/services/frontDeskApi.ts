import { apiClient } from '../../../services/apiClient';
import type {
  MemberDetail,
  MembersListResponse,
  PaymentMethod,
  PosCatalogResponse,
  PosCheckoutReceipt,
  PtBranchBoardResponse,
} from '../types';

export const frontDeskApi = {
  async listMembers(params: {
    search?: string;
    tier?: string;
    packageStatus?: string;
    registeredRange?: string;
    page?: number;
    pageSize?: number;
  }): Promise<MembersListResponse> {
    const q = new URLSearchParams();
    if (params.search && params.search.trim().length > 0) q.set('search', params.search.trim());
    if (params.tier) q.set('tier', params.tier);
    if (params.packageStatus) q.set('packageStatus', params.packageStatus);
    if (params.registeredRange) q.set('registeredRange', params.registeredRange);
    q.set('page', String(params.page ?? 1));
    q.set('pageSize', String(params.pageSize ?? 6));
    const res = await apiClient.get<MembersListResponse>(`/members?${q.toString()}`);
    return res.data;
  },

  async getMemberDetail(memberId: string): Promise<MemberDetail> {
    const res = await apiClient.get<MemberDetail>(`/members/${encodeURIComponent(memberId)}`);
    return res.data;
  },

  async createMember(payload: {
    fullName: string;
    phone: string;
    email: string;
    nationalId: string;
    gender: 'Nam' | 'Nữ';
    birthDate: string;
  }): Promise<MemberDetail> {
    const res = await apiClient.post<MemberDetail>('/members', payload);
    return res.data;
  },

  async updateMember(
    memberId: string,
    payload: {
      fullName?: string;
      phone?: string;
      email?: string;
      gender?: 'Nam' | 'Nữ';
      birthDate?: string;
    },
  ): Promise<MemberDetail> {
    const res = await apiClient.patch<MemberDetail>(
      `/members/${encodeURIComponent(memberId)}`,
      payload,
    );
    return res.data;
  },

  async getPosCatalog(branchId?: string): Promise<PosCatalogResponse> {
    const q = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
    const res = await apiClient.get<PosCatalogResponse>(`/memberships/pos-catalog${q}`);
    return res.data;
  },

  async posCheckout(payload: {
    branchId?: string;
    memberId: string;
    paymentMethod: PaymentMethod;
    serviceItems: Array<{ packageId: string; quantity: number }>;
    productItems: Array<{ productId: string; quantity: number }>;
  }): Promise<PosCheckoutReceipt> {
    const res = await apiClient.post<PosCheckoutReceipt>('/memberships/pos-checkout', payload);
    return res.data;
  },

  async getPtBranchBoard(params: {
    branchId?: string;
    from: string;
    to: string;
    staffId?: string;
    status?: string;
    search?: string;
  }): Promise<PtBranchBoardResponse> {
    const q = new URLSearchParams({
      from: params.from,
      to: params.to,
      status: params.status ?? 'all',
    });
    if (params.branchId) q.set('branchId', params.branchId);
    if (params.staffId && params.staffId !== 'all') q.set('staffId', params.staffId);
    if (params.search && params.search.trim().length > 0) q.set('search', params.search.trim());
    const res = await apiClient.get<PtBranchBoardResponse>(`/pt/branch-board?${q.toString()}`);
    return res.data;
  },

  async bookPtAppointment(payload: {
    branchId?: string;
    memberId: string;
    staffId: string;
    sessionDate: string;
    startTime: string;
    endTime: string;
  }): Promise<{ appointmentId: string }> {
    const res = await apiClient.post<{ appointmentId: string }>('/pt/appointments', payload);
    return res.data;
  },

  async updatePtAppointmentStatus(
    appointmentId: string,
    status: 'Đã hoàn thành' | 'Hủy',
  ): Promise<void> {
    await apiClient.patch(`/pt/appointments/${encodeURIComponent(appointmentId)}/status`, {
      status,
    });
  },

  async reschedulePtAppointment(
    appointmentId: string,
    payload: { sessionDate: string; startTime: string; endTime: string },
  ): Promise<void> {
    await apiClient.patch(
      `/pt/appointments/${encodeURIComponent(appointmentId)}/reschedule`,
      payload,
    );
  },
};
