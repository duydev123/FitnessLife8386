export interface CheckinMemberSnapshot {
  maHoiVien: string;
  hoTen: string;
  maHang: string;
  tenHang: string | null;
}

export interface ActiveCheckinEntry {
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
  activeSessions: ActiveCheckinEntry[];
}

export interface CheckinActionResult {
  maCheckIn: string;
  maHoiVien: string;
  maChiNhanh: string;
  code: string;
  message: string;
  thoiGian: string;
  member: CheckinMemberSnapshot | null;
  occupancy: {
    activeCount: number;
    sucChua: number;
    occupancyRate: number;
  } | null;
}

export interface CheckoutActionResult {
  maCheckIn: string;
  maHoiVien: string;
  code: string;
  message: string;
  thoiGianRa: string;
}

export interface CheckinHistoryItem {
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

export interface CheckinHistoryResult {
  items: CheckinHistoryItem[];
  total: number;
  page: number;
  limit: number;
}

