export interface BranchSummary {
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

