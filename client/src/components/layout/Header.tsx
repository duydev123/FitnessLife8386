import { LogOut, MapPin, Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ROLE_LABELS } from '../../config/roles';
import { useAuth } from '../../hooks/useAuth';
import { Badge, Button } from '../ui';
import { Breadcrumb } from './Breadcrumb';

interface HeaderProps {
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  onOpenMobileMenu?: () => void;
}

export function Header({
  sidebarCollapsed = false,
  onToggleSidebar,
  onOpenMobileMenu,
}: HeaderProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = () => {
    signOut();
    navigate('/login');
  };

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
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
        {onOpenMobileMenu && (
          <Button
            variant="outline"
            size="sm"
            className="fl-mobile-menu-trigger"
            onClick={onOpenMobileMenu}
            aria-label="Mở menu điều hướng"
            style={{ padding: '6px 8px' }}
          >
            <Menu size={16} aria-hidden="true" />
          </Button>
        )}

        {onToggleSidebar && (
          <Button
            variant="ghost"
            size="sm"
            className="fl-sidebar-desktop"
            onClick={onToggleSidebar}
            aria-label={sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            aria-expanded={!sidebarCollapsed}
            style={{ padding: '6px 8px' }}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </Button>
        )}

        <Breadcrumb />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
        {user?.branchId && (
          <span
            className="mono fl-header-secondary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              borderRadius: 'var(--fl-radius-full)',
              backgroundColor: 'var(--fl-bg-subtle)',
              border: '1px solid var(--fl-border)',
              fontSize: '12px',
              fontWeight: 500,
              color: 'var(--fl-text-primary)',
            }}
          >
            <MapPin size={13} color="var(--fl-text-secondary)" aria-hidden="true" />
            <span>{user.branchName ?? user.branchId}</span>
          </span>
        )}

        {user && (
          <span className="fl-header-secondary">
            <Badge tone="neutral">{ROLE_LABELS[user.role]}</Badge>
          </span>
        )}

        {user && (
          <span
            className="fl-header-secondary"
            style={{
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--fl-text-primary)',
            }}
          >
            {user.displayName}
          </span>
        )}

        <Button variant="outline" size="sm" onClick={handleSignOut}>
          <LogOut size={14} aria-hidden="true" />
          Đăng xuất
        </Button>
      </div>
    </header>
  );
}
