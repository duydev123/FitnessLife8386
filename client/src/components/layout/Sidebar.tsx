import {
  Building2,
  Calendar,
  CreditCard,
  Dumbbell,
  FileText,
  History,
  LayoutDashboard,
  Package,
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
    case 'building-2':
      return <Building2 {...props} />;
    case 'shield-check':
      return <ShieldCheck {...props} />;
  }
}

export function Sidebar({ collapsed = false }: { collapsed?: boolean }) {
  const { user } = useAuth();
  const items = user ? ROLE_NAVIGATION[user.role] : [];

  return (
    <aside
      aria-label="Primary navigation"
      style={{
        width: collapsed ? 'var(--fl-sidebar-collapsed-width)' : 'var(--fl-sidebar-width)',
        flexShrink: 0,
        backgroundColor: 'var(--fl-bg-dark)',
        color: 'var(--fl-text-inverse)',
        display: 'flex',
        flexDirection: 'column',
        padding: '20px 14px',
        minHeight: '100vh',
        transition: 'width 150ms ease',
      }}
    >
      <div style={{ padding: '4px 10px 24px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <div style={{ fontWeight: 700, fontSize: '1.125rem', letterSpacing: '-0.02em', whiteSpace: 'nowrap', overflow: 'hidden' }}>
          {collapsed ? 'FL' : (
            <>
              FitnessLife<span style={{ color: 'var(--fl-secondary)' }}>8386</span>
            </>
          )}
        </div>
        {!collapsed && (
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '4px' }}>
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
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'flex-start',
              gap: '10px',
              padding: '10px 12px',
              borderRadius: 'var(--fl-radius-md)',
              fontSize: '0.875rem',
              fontWeight: isActive ? 600 : 500,
              backgroundColor: isActive ? 'var(--fl-primary)' : 'transparent',
              color: isActive ? '#ffffff' : '#cbd5e1',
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
