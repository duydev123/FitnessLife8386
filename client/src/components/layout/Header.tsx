import { LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ROLE_LABELS } from '../../config/roles';
import { useAuth } from '../../hooks/useAuth';
import { Badge, Button } from '../ui';

interface HeaderProps {
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

export function Header({ sidebarCollapsed = false, onToggleSidebar }: HeaderProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = () => {
    signOut();
    navigate('/login');
  };

  return (
    <header
      className="fl-header"
      style={{
        height: 'var(--fl-header-height)',
        backgroundColor: 'var(--fl-bg-surface)',
        borderBottom: '1px solid var(--fl-border)',
        padding: '0 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 40,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {onToggleSidebar && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!sidebarCollapsed}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </Button>
        )}
        {user && <Badge tone="primary">{ROLE_LABELS[user.role]}</Badge>}
        {user?.branchId && (
          <span className="mono" style={{ fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            Branch: {user.branchName ?? user.branchId}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        {user && (
          <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--fl-text-primary)' }}>
            {user.displayName}
          </span>
        )}
        <Button variant="outline" size="sm" onClick={handleSignOut}>
          <LogOut size={15} />
          Sign out
        </Button>
      </div>
    </header>
  );
}
