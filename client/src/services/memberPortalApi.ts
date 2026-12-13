import { apiClient } from './apiClient';

export interface MemberQrPassDto {
  maHoiVien: string;
  qrToken: string;
  issuedAt: string;
  expiresAt: string;
  ttlSeconds: number;
  action?: 'CHECKIN' | 'CHECKOUT';
}

export interface MemberOverviewDto {
  profile: {
    maHoiVien: string;
    hoTen: string;
    sdt: string;
    email: string;
    cccd: string;
    gioiTinh: 'Nam' | 'Nữ';
    ngaySinh: string;
    ngayDangKy: string;
    tongChiTieuNam: number;
    diemTichLuy: number;
    maHang: string;
    tenHang: string;
    tyLeChietKhau: number;
    nextTier: {
      maHang: string;
      tenHang: string;
      dieuKienChiTieu: number;
      remainingSpend: number;
    } | null;
  };
  activePackages: Array<{
    maDangKy: string;
    maGoi: string;
    tenGoi: string;
    phanLoaiDichVu: string;
    ngayBatDau: string;
    ngayKetThuc: string;
    ngayMua?: string;
    trangThai: string;
    soBuoiPTConLai: number | null;
    soBuoiPTDaDat?: number;
    soBuoiPTCoTheDat?: number;
  }>;
  activePackagesTotal?: number;
  qrEligibility?: {
    eligible: boolean;
    mode: 'CHECKIN' | 'CHECKOUT' | 'NONE';
  };
  upcomingAppointments: Array<{
    maLichHen: string;
    maChiNhanh: string;
    tenChiNhanh: string;
    maNhanVien: string;
    tenHlv: string;
    ngayTap: string;
    batDau: string;
    ketThuc: string;
    trangThai: string;
  }>;
  recentCheckins: Array<{
    maCheckIn: string;
    maChiNhanh: string;
    tenChiNhanh: string;
    thoiGianVao: string;
    thoiGianRa: string | null;
  }>;
}

export interface MemberStoreCatalogDto {
  branch: { maChiNhanh: string; tenChiNhanh: string; trangThai: string };
  branches: Array<{ maChiNhanh: string; tenChiNhanh: string; trangThai: string }>;
  packages: Array<{
    maGoi: string;
    tenGoi: string;
    phanLoaiDichVu: string;
    thoiHanSuDung: number | null;
    donGiaNiemYet: number;
    soBuoiPT: number | null;
    trangThaiTaiChiNhanh: 'Đang hoạt động' | 'Tạm ngừng';
  }>;
  products: Array<{
    maSanPham: string;
    tenSanPham: string;
    loaiSanPham: string;
    donGiaNiemYet: number;
    soLuongTon: number;
    trangThaiTonKho: 'Hết hàng' | 'Sắp hết hàng' | 'Bình thường';
  }>;
}

export interface OnlineCheckoutReceiptDto {
  maHoaDon: string;
  transactionRef?: string;
  maChiNhanh: string;
  kenhLap: 'Online';
  hinhThucThanhToan: 'VNPay' | 'Thẻ';
  tongTien: number;
  giamGia: number;
  thanhTien: number;
  trangThai: string;
  expiresAt?: string;
  paymentMode: 'SIMULATED_SANDBOX';
}

export interface MemberInvoiceDetailDto {
  maHoaDon: string;
  transactionRef: string;
  maChiNhanh: string;
  tenChiNhanh: string;
  ngayLap: string;
  expiresAt: string;
  isExpired: boolean;
  canPay: boolean;
  kenhLap: string;
  hinhThucThanhToan: 'VNPay' | 'Thẻ' | string;
  tongTien: number;
  giamGia: number;
  thanhTien: number;
  trangThai: string;
  paymentMode: 'SIMULATED_SANDBOX' | 'DISABLED';
  member: {
    maHoiVien: string;
    hoTen: string;
    tenHang: string;
  };
  serviceItems: Array<{
    maGoi: string;
    tenGoi: string;
    phanLoaiDichVu: string;
    soLuong: number;
    donGia: number;
    thanhTien: number;
  }>;
  productItems: Array<{
    maSanPham: string;
    tenSanPham: string;
    loaiSanPham: string;
    soLuong: number;
    donGia: number;
    thanhTien: number;
  }>;
  registrations: Array<{
    maDangKy: string;
    maGoi: string;
    tenGoi: string;
    ngayBatDau: string;
    ngayKetThuc: string;
    trangThai: string;
    soBuoiPTConLai: number | null;
  }>;
}

export interface MemberPtOptionsDto {
  branches: Array<{ maChiNhanh: string; tenChiNhanh: string; ptServiceStatus: string }>;
  packages: MemberOverviewDto['activePackages'];
  trainers: Array<{ maNhanVien: string; maChiNhanh: string; hoTen: string }>;
}

export interface MemberPtSlotDto {
  batDau: string;
  ketThuc: string;
  available: boolean;
}

export interface MemberHistoryCheckinDto {
  maCheckIn: string;
  maChiNhanh: string;
  tenChiNhanh: string;
  thoiGianVao: string;
  thoiGianRa: string | null;
  durationMinutes: number | null;
  cuaKiemSoat: string;
}

export interface MemberHistoryPtDto {
  maLichHen: string;
  maDangKy: string | null;
  maChiNhanh: string;
  tenChiNhanh: string;
  maNhanVien: string;
  tenHlv: string;
  ngayTap: string;
  batDau: string;
  ketThuc: string;
  trangThai: string;
  diemDanhGia: number | null;
  nhanXet: string | null;
  canReview: boolean;
}

export interface MemberHistoryInvoiceDto {
  maHoaDon: string;
  maChiNhanh: string;
  tenChiNhanh: string;
  ngayLap: string;
  tongTien: number;
  giamGia: number;
  thanhTien: number;
  kenhLap: string;
  hinhThucThanhToan: string;
  trangThai: string;
  itemsSummary: string[];
}

export interface MemberMembershipsPageDto {
  items: MemberOverviewDto['activePackages'];
  total: number;
  summary: {
    active: number;
    expiringSoon: number;
    totalBookablePtSessions: number;
  };
}

export const memberPortalApi = {
  getOverview: () => apiClient.get<MemberOverviewDto>('/member-portal/overview'),
  getQrPass: () => apiClient.get<MemberQrPassDto>('/member-portal/qr-pass'),

  getMemberships: (params?: {
    search?: string;
    status?: string;
    category?: string;
    sort?: string;
    page?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status) qs.set('status', params.status);
    if (params?.category) qs.set('category', params.category);
    if (params?.sort) qs.set('sort', params.sort);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString();
    return apiClient.get<MemberMembershipsPageDto>(
      `/member-portal/memberships${suffix ? `?${suffix}` : ''}`,
    );
  },

  updateProfile: (payload: {
    hoTen: string;
    sdt: string;
    gioiTinh: 'Nam' | 'Nữ';
    ngaySinh: string;
  }) => apiClient.patch<MemberOverviewDto>('/member-portal/profile', payload),

  getStoreCatalog: (params: {
    branchId: string;
    search?: string;
    category?: 'all' | 'packages' | 'products';
  }) => {
    const qs = new URLSearchParams({ branchId: params.branchId });
    if (params.search) qs.set('search', params.search);
    if (params.category) qs.set('category', params.category);
    return apiClient.get<MemberStoreCatalogDto>(`/member-portal/store/catalog?${qs.toString()}`);
  },

  checkout: (payload: {
    branchId: string;
    paymentMethod: 'VNPay' | 'Thẻ';
    idempotencyKey?: string;
    serviceItems: Array<{ maGoi: string; soLuong: number }>;
    productItems: Array<{ maSanPham: string; soLuong: number }>;
  }) => apiClient.post<OnlineCheckoutReceiptDto>('/member-portal/store/checkout', payload),

  getPaymentSession: (maHoaDon: string) =>
    apiClient.get<MemberInvoiceDetailDto>(`/member-portal/store/payments/${encodeURIComponent(maHoaDon)}`),

  paymentCallback: (payload: {
    maHoaDon: string;
    status: 'PAID' | 'FAILED' | 'CANCELLED' | 'TIMEOUT';
    signature?: string;
  }) =>
    apiClient.post<{ maHoaDon: string; trangThai: string; idempotent: boolean }>(
      '/member-portal/store/payment-callback',
      payload,
    ),

  retryPayment: (maHoaDon: string, paymentMethod?: 'VNPay' | 'Thẻ') =>
    apiClient.post<MemberInvoiceDetailDto>(
      `/member-portal/store/payments/${encodeURIComponent(maHoaDon)}/retry`,
      paymentMethod ? { paymentMethod } : {},
    ),

  cancelPendingPayment: (maHoaDon: string) =>
    apiClient.post<{ maHoaDon: string; trangThai: string }>(
      `/member-portal/store/payments/${encodeURIComponent(maHoaDon)}/cancel`,
      {},
    ),

  getInvoiceDetail: (maHoaDon: string) =>
    apiClient.get<MemberInvoiceDetailDto>(
      `/member-portal/history/invoices/${encodeURIComponent(maHoaDon)}`,
    ),

  getPtOptions: () => apiClient.get<MemberPtOptionsDto>('/member-portal/pt/options'),

  getPtSlots: (params: { branchId: string; staffId: string; date: string }) => {
    const qs = new URLSearchParams(params);
    return apiClient.get<MemberPtSlotDto[]>(`/member-portal/pt/slots?${qs.toString()}`);
  },

  bookPt: (payload: {
    maDangKy: string;
    maNhanVien: string;
    maChiNhanh: string;
    ngayTap: string;
    batDau: string;
    ketThuc: string;
  }) => apiClient.post<{ maLichHen: string }>('/member-portal/pt/appointments', payload),

  reschedulePt: (
    appointmentId: string,
    payload: {
      maChiNhanh: string;
      maNhanVien: string;
      ngayTap: string;
      batDau: string;
      ketThuc: string;
    },
  ) =>
    apiClient.patch<{ updated: boolean }>(
      `/member-portal/pt/appointments/${encodeURIComponent(appointmentId)}/reschedule`,
      payload,
    ),

  cancelPt: (appointmentId: string) =>
    apiClient.patch<{ cancelled: boolean }>(
      `/member-portal/pt/appointments/${encodeURIComponent(appointmentId)}/cancel`,
    ),

  getCheckinHistory: (params?: {
    branchId?: string;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.branchId) qs.set('branchId', params.branchId);
    if (params?.from) qs.set('from', params.from);
    if (params?.to) qs.set('to', params.to);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    return apiClient.get<MemberHistoryCheckinDto[]>(
      `/member-portal/history/checkins?${qs.toString()}`,
    );
  },

  getPtHistory: (page = 1, limit = 15) =>
    apiClient.get<MemberHistoryPtDto[]>(`/member-portal/history/pt?page=${page}&limit=${limit}`),

  getInvoiceHistory: (page = 1, limit = 15) =>
    apiClient.get<MemberHistoryInvoiceDto[]>(
      `/member-portal/history/invoices?page=${page}&limit=${limit}`,
    ),

  submitReview: (payload: { maLichHen: string; diemDanhGia: number; nhanXet?: string }) =>
    apiClient.post<{ submitted: boolean }>('/member-portal/reviews', payload),
};

