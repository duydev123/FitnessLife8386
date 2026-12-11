import { apiClient } from './apiClient';

export interface BranchSummaryDto {
  maChiNhanh: string;
  tenChiNhanh: string;
  trangThai: 'Đang hoạt động' | 'Tạm dừng' | 'Đóng cửa';
  diaChi: string;
  soDienThoai: string;
  gioMoCua: string;
  gioDongCua: string;
  sucChua: number;
  activeCheckins: number;
  occupancyRate: number;
}

export interface ActiveCheckinEntryDto {
  maCheckIn: string;
  maHoiVien: string;
  hoTen: string;
  maHang: string;
  tenHang: string | null;
  maChiNhanh: string;
  thoiGianVao: string;
}

export interface BranchOccupancyDto {
  maChiNhanh: string;
  tenChiNhanh: string;
  trangThai: string;
  gioMoCua: string;
  gioDongCua: string;
  sucChua: number;
  activeCount: number;
  occupancyRate: number;
  activeSessions: ActiveCheckinEntryDto[];
}

export interface CheckinActionResultDto {
  maCheckIn: string;
  maHoiVien: string;
  maChiNhanh: string;
  code: string;
  message: string;
  thoiGian: string;
  member: {
    maHoiVien: string;
    hoTen: string;
    maHang: string;
    tenHang: string | null;
  } | null;
  occupancy: {
    activeCount: number;
    sucChua: number;
    occupancyRate: number;
  } | null;
}

export interface CheckoutActionResultDto {
  maCheckIn: string;
  maHoiVien: string;
  code: string;
  message: string;
  thoiGianRa: string;
}

export interface CheckinHistoryItemDto {
  maCheckIn: string;
  maHoiVien: string;
  hoTen: string;
  maHang: string;
  maChiNhanh: string;
  tenChiNhanh: string;
  thoiGianVao: string;
  thoiGianRa: string | null;
  cuaKiemSoat: string;
  thietBi: string;
}

export const checkinApi = {
  listBranches: () => apiClient.get<BranchSummaryDto[]>('/branches'),

  getOccupancy: (branchId: string) =>
    apiClient.get<BranchOccupancyDto>(`/checkin/occupancy/${encodeURIComponent(branchId)}`),

  checkIn: (payload: {
    maHoiVien?: string;
    qrToken?: string;
    verifyLast4?: string;
    branchId?: string;
    cuaKiemSoat?: string;
    thietBi?: string;
  }) => apiClient.post<CheckinActionResultDto>('/checkin', payload),

  checkOut: (payload: { maHoiVien?: string; qrToken?: string; verifyLast4?: string; branchId?: string }) =>
    apiClient.post<CheckoutActionResultDto>('/checkin/checkout', payload),

  getHistory: (params?: {
    branchId?: string;
    maHoiVien?: string;
    from?: string;
    to?: string;
    activeOnly?: boolean;
    page?: number;
    limit?: number;
  }) => {
    const search = new URLSearchParams();
    if (params?.branchId) search.set('branchId', params.branchId);
    if (params?.maHoiVien) search.set('maHoiVien', params.maHoiVien);
    if (params?.from) search.set('from', params.from);
    if (params?.to) search.set('to', params.to);
    if (params?.activeOnly !== undefined) search.set('activeOnly', String(params.activeOnly));
    if (params?.page) search.set('page', String(params.page));
    if (params?.limit) search.set('limit', String(params.limit));
    const qs = search.toString();
    return apiClient.get<CheckinHistoryItemDto[]>(`/checkin/history${qs ? `?${qs}` : ''}`);
  },
};

