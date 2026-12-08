import {
  Building2,
  Calendar,
  CreditCard,
  Dumbbell,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Package,
  ScanLine,
  ShieldCheck,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { ROLE_NAVIGATION, type NavItem } from '../../config/navigation';
import { ROLE_LABELS } from '../../config/roles';
import { useAuth } from '../../hooks/useAuth';

function renderIcon(name: NavItem['iconName']) {
  const props = { size: 17 };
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return (parts[0] ?? 'U').slice(0, 2).toUpperCase();
  return `${parts[parts.length - 2]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
}

export function Sidebar({ collapsed = false }: { collapsed?: boolean }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const items = user ? ROLE_NAVIGATION[user.role] : [];

  const handleSignOut = () => {
    signOut();
    navigate('/login');
  };

  return (
    <aside
      aria-label="Primary navigation"
      style={{
        width: collapsed ? 'var(--fl-sidebar-collapsed-width)' : 'var(--fl-sidebar-width)',
        flexShrink: 0,
        backgroundColor: 'var(--fl-bg-surface)',
        color: 'var(--fl-text-primary)',
        borderRight: '1px solid var(--fl-border)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '16px 12px',
        minHeight: '100vh',
        position: 'sticky',
        top: 0,
        height: '100vh',
        transition: 'width 150ms ease',
      }}
    >
      <div>
        {/* Brand Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-start',
            gap: '10px',
            padding: '4px 8px 18px',
          }}
        >
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: 'var(--fl-radius-md)',
              backgroundColor: 'var(--fl-primary)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Dumbbell size={17} />
          </div>
          {!collapsed && (
            <span
              style={{
                fontWeight: 700,
                fontSize: '1.05rem',
                letterSpacing: '-0.02em',
                color: 'var(--fl-text-primary)',
              }}
            >
              FitnessLife
            </span>
          )}
        </div>

        {/* Navigation Links */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '6px' }}>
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
                padding: '9px 12px',
                borderRadius: 'var(--fl-radius-md)',
                fontSize: '0.875rem',
                fontWeight: isActive ? 600 : 500,
                backgroundColor: isActive ? 'var(--fl-bg-subtle)' : 'transparent',
                color: isActive ? 'var(--fl-text-primary)' : 'var(--fl-text-secondary)',
                transition: 'background-color 120ms ease, color 120ms ease',
              })}
            >
              {renderIcon(item.iconName)}
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Bottom User Profile & Sign Out */}
      {user && (
        <div
          style={{
            borderTop: '1px solid var(--fl-border)',
            paddingTop: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'flex-start',
              gap: '10px',
              padding: '0 4px',
            }}
          >
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: 'var(--fl-radius-full)',
                backgroundColor: 'var(--fl-bg-subtle)',
                border: '1px solid var(--fl-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--fl-text-primary)',
                flexShrink: 0,
              }}
            >
              {getInitials(user.displayName)}
            </div>
            {!collapsed && (
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    color: 'var(--fl-text-primary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {user.displayName}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
                  {ROLE_LABELS[user.role]}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'flex-start',
              gap: '8px',
              padding: '8px 10px',
              borderRadius: 'var(--fl-radius-md)',
              border: 'none',
              backgroundColor: 'transparent',
              color: 'var(--fl-text-secondary)',
              fontSize: '0.8125rem',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            <LogOut size={15} />
            {!collapsed && <span>Đăng xuất</span>}
          </button>
        </div>
      )}
    </aside>
  );
}
