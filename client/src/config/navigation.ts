import { ROLES, type UserRole } from '../types/auth.types';

export interface NavItem {
  label: string;
  path: string;
  iconName:
    | 'layout-dashboard'
    | 'credit-card'
    | 'calendar'
    | 'history'
    | 'users'
    | 'shopping-bag'
    | 'scan-line'
    | 'dumbbell'
    | 'package'
    | 'file-text'
    | 'receipt'
    | 'heart-pulse'
    | 'building-2'
    | 'shield-check';
}

export const ROLE_NAVIGATION: Record<UserRole, readonly NavItem[]> = {
  [ROLES.MEMBER]: [
    { label: 'Tổng quan', path: '/member', iconName: 'layout-dashboard' },
    { label: 'Gói tập của tôi', path: '/member/memberships', iconName: 'credit-card' },
    { label: 'Cửa hàng', path: '/member/plans', iconName: 'shopping-bag' },
    { label: 'Đặt lịch PT', path: '/member/pt-booking', iconName: 'calendar' },
    { label: 'Hóa đơn', path: '/member/invoices', iconName: 'receipt' },
    { label: 'Lịch sử & đánh giá', path: '/member/history', iconName: 'history' },
  ],
  [ROLES.FRONT_DESK]: [
    { label: 'Quản lý hội viên', path: '/front-desk/members', iconName: 'users' },
    { label: 'Quầy thanh toán', path: '/front-desk/pos', iconName: 'shopping-bag' },
    { label: 'Quản lý lịch hẹn PT', path: '/front-desk/pt-appointments', iconName: 'calendar' },
  ],
  [ROLES.PERSONAL_TRAINER]: [
    { label: 'Đăng ký ca làm việc', path: '/trainer/schedule', iconName: 'calendar' },
    { label: 'Lịch dạy cá nhân', path: '/trainer', iconName: 'dumbbell' },
    { label: 'Đánh giá & thống kê', path: '/trainer/sessions', iconName: 'layout-dashboard' },
  ],
  [ROLES.BRANCH_MANAGER]: [
    { label: 'Tổng quan chi nhánh', path: '/branch-manager', iconName: 'layout-dashboard' },
    { label: 'Quản lý hóa đơn', path: '/branch-manager/invoices', iconName: 'receipt' },
    { label: 'Kho hàng & chuyển kho', path: '/branch-manager/inventory', iconName: 'package' },
    { label: 'Vận hành & hội viên', path: '/branch-manager/member-care', iconName: 'users' },
  ],
  [ROLES.HEADQUARTERS]: [
    { label: 'Tổng quan toàn hệ thống', path: '/hq', iconName: 'layout-dashboard' },
    { label: 'Quản lý danh mục', path: '/hq/catalog', iconName: 'building-2' },
    { label: 'Nhân sự & điều chuyển', path: '/hq/hr-transfers', iconName: 'users' },
    { label: 'Lương & hoa hồng PT', path: '/hq/payroll', iconName: 'receipt' },
  ],
  [ROLES.KIOSK]: [{ label: 'Kiosk Check-in', path: '/kiosk', iconName: 'scan-line' }],
};
