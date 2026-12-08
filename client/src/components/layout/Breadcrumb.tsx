import { ChevronRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

const SEGMENT_LABELS: Record<string, string> = {
  member: 'Member',
  'front-desk': 'Front Desk',
  trainer: 'Personal Trainer',
  'branch-manager': 'Quản lý chi nhánh',
  hq: 'Headquarters',
  kiosk: 'Kiosk',
  plans: 'Membership Plans',
  'pt-booking': 'PT Booking',
  history: 'History',
  members: 'Members',
  pos: 'POS Checkout',
  checkin: 'Check-in / Out',
  schedule: 'Weekly Schedule',
  sessions: 'Sessions',
  staff: 'Staff & History',
  inventory: 'Kho hàng & chuyển kho',
  invoices: 'Quản lý hóa đơn',
  'member-care': 'Vận hành & hội viên',
  catalog: 'Branches & Catalog',
  operations: 'Operations Audit',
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
        fontSize: '0.8125rem',
        color: 'var(--fl-text-muted)',
        marginBottom: '16px',
      }}
    >
      {segments.map((segment, index) => {
        const to = `/${segments.slice(0, index + 1).join('/')}`;
        const isLast = index === segments.length - 1;
        const label = segment === 'branch-manager' && segments.length === 1
          ? 'Tổng quan chi nhánh'
          : SEGMENT_LABELS[segment] ?? segment;

        return (
          <span key={to} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            {index > 0 && <ChevronRight size={14} />}
            {isLast ? (
              <span style={{ color: 'var(--fl-text-primary)', fontWeight: 500 }}>{label}</span>
            ) : (
              <Link to={to}>{label}</Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}

