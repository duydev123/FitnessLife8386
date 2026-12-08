import { ChevronRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

const SEGMENT_LABELS: Record<string, string> = {
  member: 'Hội viên',
  'front-desk': 'Lễ tân',
  trainer: 'Huấn luyện viên PT',
  'branch-manager': 'Quản lý chi nhánh',
  hq: 'Trụ sở chính (HQ)',
  kiosk: 'Kiosk tự động',
  plans: 'Gói dịch vụ',
  'pt-booking': 'Đặt lịch PT',
  history: 'Lịch sử & đánh giá',
  members: 'Quản lý hội viên',
  pos: 'Quầy thanh toán',
  checkin: 'Check-in / Check-out',
  schedule: 'Lịch dạy cá nhân',
  sessions: 'Đánh giá & thống kê',
  staff: 'Nhân sự chi nhánh',
  inventory: 'Kho hàng & chuyển kho',
  invoices: 'Quản lý hóa đơn',
  'member-care': 'Vận hành & hội viên',
  catalog: 'Quản lý danh mục',
  operations: 'Nhân sự & điều chuyển',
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
        gap: '6px',
        fontSize: '13px',
        lineHeight: '18px',
        color: 'var(--fl-text-muted)',
        minWidth: 0,
      }}
    >
      {segments.map((segment, index) => {
        const to = `/${segments.slice(0, index + 1).join('/')}`;
        const isLast = index === segments.length - 1;
        const label =
          segment === 'branch-manager' && segments.length === 1
            ? 'Tổng quan chi nhánh'
            : (SEGMENT_LABELS[segment] ?? segment);

        return (
          <span key={to} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
            {index > 0 && <ChevronRight size={14} aria-hidden="true" />}
            {isLast ? (
              <span
                style={{
                  color: 'var(--fl-text-primary)',
                  fontWeight: 600,
                  fontSize: '14px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {label}
              </span>
            ) : (
              <Link to={to} style={{ color: 'var(--fl-text-muted)', whiteSpace: 'nowrap' }}>
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
