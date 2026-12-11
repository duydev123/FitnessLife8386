import { ChevronRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

const SEGMENT_LABELS: Record<string, string> = {
  member: 'Cổng hội viên',
  'front-desk': 'Lễ tân & bán hàng',
  trainer: 'Huấn luyện viên',
  'branch-manager': 'Quản lý chi nhánh',
  hq: 'Ban giám đốc (HQ)',
  kiosk: 'Kiosk',
  plans: 'Cửa hàng',
  checkout: 'Thanh toán',
  payment: 'Cổng thanh toán',
  result: 'Kết quả thanh toán',
  memberships: 'Gói tập của tôi',
  'pt-booking': 'Đặt lịch PT',
  history: 'Lịch sử & đánh giá',
  members: 'Quản lý hội viên',
  pos: 'Quầy thanh toán',
  'pt-appointments': 'Quản lý lịch hẹn PT',
  schedule: 'Đăng ký ca làm việc',
  sessions: 'Đánh giá & thống kê',
  inventory: 'Kho hàng & chuyển kho',
  invoices: 'Hóa đơn',
  'member-care': 'Vận hành & hội viên',
  catalog: 'Quản lý danh mục',
  'hr-transfers': 'Nhân sự & điều chuyển',
  operations: 'Nhân sự & điều chuyển',
  payroll: 'Lương & hoa hồng PT',
};

export function Breadcrumb() {
  const { pathname } = useLocation();
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        minWidth: 0,
        overflow: 'hidden',
        fontSize: '0.9375rem',
        lineHeight: '22px',
        color: 'var(--fl-text-muted)',
      }}
    >
      {segments.map((segment, index) => {
        const to = `/${segments.slice(0, index + 1).join('/')}`;
        const isLast = index === segments.length - 1;
        const label =
          segment === 'branch-manager' && segments.length === 1
            ? 'Tổng quan chi nhánh'
            : segment === 'member' && segments.length === 1
              ? 'Tổng quan hội viên'
              : segment === 'hq' && segments.length === 1
                ? 'Tổng quan toàn hệ thống'
                : (SEGMENT_LABELS[segment] ?? segment);

        return (
          <span
            key={to}
            className={isLast ? 'inline-flex items-center gap-1.5 sm:gap-2 min-w-0 overflow-hidden' : 'hidden sm:inline-flex items-center gap-2 min-w-0 overflow-hidden'}
          >
            {index > 0 && <ChevronRight size={16} aria-hidden="true" className="hidden sm:inline-block shrink-0" />}
            {isLast ? (
              <span
                className="text-sm sm:text-base font-bold text-zinc-950 truncate min-w-0"
              >
                {label}
              </span>
            ) : (
              <Link
                to={to}
                className="hidden sm:inline truncate max-w-[130px] md:max-w-[220px] lg:max-w-none font-medium text-zinc-500 hover:text-zinc-900"
              >
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
