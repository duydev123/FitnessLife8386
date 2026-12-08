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
    { label: 'Overview', path: '/member', iconName: 'layout-dashboard' },
    { label: 'Membership Plans', path: '/member/plans', iconName: 'credit-card' },
    { label: 'PT Booking', path: '/member/pt-booking', iconName: 'calendar' },
    { label: 'Check-in & Invoices', path: '/member/history', iconName: 'history' },
  ],
  [ROLES.FRONT_DESK]: [
    { label: 'Reception Desk', path: '/front-desk', iconName: 'layout-dashboard' },
    { label: 'Members', path: '/front-desk/members', iconName: 'users' },
    { label: 'POS Checkout', path: '/front-desk/pos', iconName: 'shopping-bag' },
    { label: 'Check-in / Out', path: '/front-desk/checkin', iconName: 'scan-line' },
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
    { label: 'HQ Executive', path: '/hq', iconName: 'layout-dashboard' },
    { label: 'Branches & Catalog', path: '/hq/catalog', iconName: 'building-2' },
    { label: 'Operations Audit', path: '/hq/operations', iconName: 'shield-check' },
  ],
  [ROLES.KIOSK]: [{ label: 'Kiosk Check-in', path: '/kiosk', iconName: 'scan-line' }],
};

