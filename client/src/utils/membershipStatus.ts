export const EXPIRING_SOON_DAYS = 14;

export interface MembershipProgress {
  percent: number;
  daysLeft: number;
  totalDays: number;
}

export function getMembershipProgress(startIso: string, endIso: string): MembershipProgress {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  const now = Date.now();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return { percent: 0, daysLeft: 0, totalDays: 0 };
  }
  const dayMs = 86_400_000;
  const totalDays = Math.max(1, Math.round((end - start) / dayMs));
  const daysLeft = Math.max(0, Math.ceil((end - now) / dayMs));
  const percent = Math.max(0, Math.min(100, Math.round(((end - now) / (end - start)) * 100)));
  return { percent, daysLeft, totalDays };
}

export const CANONICAL_SERVICE_CATEGORIES = ['Gym', 'Yoga', 'PT 1-1', 'Spa'] as const;
export type CanonicalServiceCategory = (typeof CANONICAL_SERVICE_CATEGORIES)[number];

export function isPtPackageType(phanLoaiDichVu: string): boolean {
  const normalized = phanLoaiDichVu.trim();
  return normalized === 'PT 1-1' || normalized === 'PT';
}

export function getMembershipStatusBadge(
  trangThai: string,
  daysLeft: number,
): { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' } {
  if (trangThai === 'Hết hạn' || (trangThai === 'Đang hiệu lực' && daysLeft <= 0)) {
    return { label: 'Hết hạn', tone: 'neutral' };
  }
  if (trangThai === 'Chờ thanh toán') {
    return { label: 'Chờ thanh toán', tone: 'warning' };
  }
  if (trangThai === 'Đang hiệu lực' && daysLeft <= EXPIRING_SOON_DAYS) {
    return { label: 'Sắp hết hạn', tone: 'warning' };
  }
  if (trangThai === 'Đang hiệu lực') {
    return { label: 'Đang hiệu lực', tone: 'success' };
  }
  return { label: trangThai, tone: 'neutral' };
}

