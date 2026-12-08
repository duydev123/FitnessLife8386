export interface CareMember {
  MaHoiVien: string;
  HoTen: string;
  SDT: string;
  Email: string;
  TenHang: string;
  TenGoi?: string;
  NgayKetThuc?: string;
  LanCuoiCheckIn?: string | null;
}

export interface MemberCareLists {
  expiringMembers: CareMember[];
  inactiveMembers: CareMember[];
}

export interface BranchService {
  serviceId: string;
  serviceName: string;
  category: string;
  durationDays: number | null;
  price: number | string;
  status: 'Đang hoạt động' | 'Tạm ngừng';
  updatedAt: string;
}

export interface TrainerPerformance {
  ptId: string;
  ptName: string;
  totalSessions: number | string;
  completedSessions: number | string;
  cancelledSessions: number | string;
  ratingCount: number | string;
  avgRating: number | string | null;
  hoursWorked: number | string;
}

export interface TrainerReport {
  branchId: string;
  month: string;
  trainers: TrainerPerformance[];
}
