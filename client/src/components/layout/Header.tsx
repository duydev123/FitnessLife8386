import { MapPin, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../ui';
import { Breadcrumb } from './Breadcrumb';

interface HeaderProps {
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  onOpenMobileMenu?: () => void;
}

export function Header({ sidebarCollapsed = false, onToggleSidebar }: HeaderProps) {
  const { user } = useAuth();

  return (
    <header
      className="fl-header-bar"
      style={{
        height: 'var(--fl-header-height)',
        backgroundColor: 'var(--fl-bg-surface)',
        borderBottom: '1px solid var(--fl-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        position: 'sticky',
        top: 0,
        zIndex: 40,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
        {onToggleSidebar && (
          <Button
            variant="ghost"
            size="sm"
            className="fl-sidebar-desktop"
            onClick={onToggleSidebar}
            aria-label={sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            aria-expanded={!sidebarCollapsed}
            style={{ padding: '6px' }}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </Button>
        )}
        <Breadcrumb />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
        {user?.branchId && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 12px',
              borderRadius: 'var(--fl-radius-full)',
              border: '1px solid var(--fl-border)',
              backgroundColor: 'var(--fl-bg-canvas)',
              fontSize: '0.8125rem',
              fontWeight: 500,
              color: 'var(--fl-text-primary)',
            }}
          >
            <MapPin size={14} color="var(--fl-text-muted)" />
            {user.branchName ?? user.branchId}
          </span>
        )}
        {user && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '5px 12px',
              borderRadius: 'var(--fl-radius-full)',
              border: '1px solid var(--fl-border)',
              backgroundColor: 'var(--fl-bg-surface)',
              fontSize: '0.8125rem',
              fontWeight: 500,
              color: 'var(--fl-text-primary)',
            }}
          >
            {user.displayName}
          </span>
        )}
      </div>
    </header>
  );
}
