import {
  Building2,
  Calendar,
  CreditCard,
  Dumbbell,
  FileText,
  History,
  HeartPulse,
  LayoutDashboard,
  Package,
  Receipt,
  ScanLine,
  ShieldCheck,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { ROLE_NAVIGATION, type NavItem } from '../../config/navigation';
import { useAuth } from '../../hooks/useAuth';

function renderIcon(name: NavItem['iconName']) {
  const props = { size: 18 };
  switch (name) {
    case 'layout-dashboard':
      return <LayoutDashboard {...props} />;
    case 'credit-card':
      return <CreditCard {...props} />;
    case 'calendar':
      return <Calendar {...props} />;
    case 'history':
      return <History {...props} />;
    case 'users':
      return <Users {...props} />;
    case 'shopping-bag':
      return <ShoppingBag {...props} />;
    case 'scan-line':
      return <ScanLine {...props} />;
    case 'dumbbell':
      return <Dumbbell {...props} />;
    case 'package':
      return <Package {...props} />;
    case 'file-text':
      return <FileText {...props} />;
    case 'receipt':
      return <Receipt {...props} />;
    case 'heart-pulse':
      return <HeartPulse {...props} />;
    case 'building-2':
      return <Building2 {...props} />;
    case 'shield-check':
      return <ShieldCheck {...props} />;
  }
}

interface SidebarProps {
  collapsed?: boolean;
  mobileOpen?: boolean;
  onNavigate?: () => void;
}

export function Sidebar({ collapsed = false, mobileOpen = false, onNavigate }: SidebarProps) {
  const { user } = useAuth();
  const items = user ? ROLE_NAVIGATION[user.role] : [];

  return (
    <aside
      aria-label="Primary navigation"
      className={`fl-sidebar${mobileOpen ? ' is-mobile-open' : ''}`}
      data-collapsed={collapsed}
      style={{
        width: collapsed ? 'var(--fl-sidebar-collapsed-width)' : 'var(--fl-sidebar-width)',
        flexShrink: 0,
        backgroundColor: 'var(--fl-sidebar-surface)',
        color: 'var(--fl-sidebar-ink)',
        display: 'flex',
        flexDirection: 'column',
        padding: '20px 14px',
        minHeight: '100dvh',
        transition: 'width 150ms ease',
      }}
    >
      <div style={{ padding: '4px 10px 24px', borderBottom: '1px solid rgba(36,36,36,0.1)' }}>
        <div style={{ fontWeight: 700, fontSize: '1.125rem', letterSpacing: '-0.02em', whiteSpace: 'nowrap', overflow: 'hidden' }}>
          {collapsed ? 'FL' : (
            <>
              FitnessLife<span style={{ color: 'var(--fl-secondary)' }}>8386</span>
            </>
          )}
        </div>
        {!collapsed && (
          <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginTop: '4px' }}>
            Gym Management Platform
          </div>
        )}
      </div>

      <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '20px' }}>
        {items.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end
            title={collapsed ? item.label : undefined}
            onClick={onNavigate}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'flex-start',
              gap: '10px',
              padding: '10px 12px',
              borderRadius: 'var(--fl-radius-md)',
              fontSize: '0.875rem',
              fontWeight: isActive ? 600 : 500,
              backgroundColor: isActive ? 'var(--fl-bg-surface)' : 'transparent',
              color: isActive ? 'var(--fl-sidebar-ink)' : 'var(--fl-text-secondary)',
              border: isActive ? '1px solid var(--fl-border)' : '1px solid transparent',
            })}
          >
            {renderIcon(item.iconName)}
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
