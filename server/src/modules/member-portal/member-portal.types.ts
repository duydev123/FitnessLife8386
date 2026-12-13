export interface MemberProfileDto {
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
}

export interface MemberActivePackageDto {
  maDangKy: string;
  maGoi: string;
  tenGoi: string;
  phanLoaiDichVu: string;
  ngayBatDau: string;
  ngayKetThuc: string;
  ngayMua?: string | undefined;
  trangThai: string;
  soBuoiPTConLai: number | null;
  soBuoiPTDaDat?: number;
  soBuoiPTCoTheDat?: number;
}

export interface MemberMembershipsPageDto {
  items: MemberActivePackageDto[];
  total: number;
  summary: {
    active: number;
    expiringSoon: number;
    totalBookablePtSessions: number;
  };
}

export interface MemberOverviewDto {
  profile: MemberProfileDto;
  activePackages: MemberActivePackageDto[];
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
  branch: {
    maChiNhanh: string;
    tenChiNhanh: string;
    trangThai: string;
  };
  branches: Array<{
    maChiNhanh: string;
    tenChiNhanh: string;
    trangThai: string;
  }>;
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
  paymentMode: 'SIMULATED_SANDBOX' | 'DISABLED';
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
  branches: Array<{
    maChiNhanh: string;
    tenChiNhanh: string;
    ptServiceStatus: string;
  }>;
  packages: MemberActivePackageDto[];
  trainers: Array<{
    maNhanVien: string;
    maChiNhanh: string;
    hoTen: string;
  }>;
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

