import {
  Building2,
  Calendar,
  CreditCard,
  Dumbbell,
  FileText,
  HeartPulse,
  History,
  LayoutDashboard,
  LogOut,
  Package,
  Receipt,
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
  const props = { size: 16, 'aria-hidden': true as const };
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

function getInitials(name?: string): string {
  if (!name) return 'FL';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

interface SidebarProps {
  collapsed?: boolean;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

function SidebarContent({
  collapsed = false,
  onNavigate,
  mobileHeaderAction,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
  mobileHeaderAction?: React.ReactNode;
}) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const items = user ? ROLE_NAVIGATION[user.role] : [];

  const handleSignOut = () => {
    signOut();
    onNavigate?.();
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }}>
      <div>
        <div
          style={{
            height: 'var(--fl-header-height)',
            padding: collapsed ? '0 14px' : '0 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: mobileHeaderAction ? 'space-between' : collapsed ? 'center' : 'flex-start',
            gap: '10px',
            borderBottom: '1px solid var(--fl-border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: 'var(--fl-radius-md)',
                backgroundColor: 'var(--fl-primary)',
                color: 'var(--fl-on-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Dumbbell size={18} aria-hidden="true" />
            </div>
            {!collapsed && (
              <span
                style={{
                  fontWeight: 600,
                  fontSize: '16px',
                  lineHeight: '24px',
                  letterSpacing: '-0.2px',
                  color: 'var(--fl-sidebar-ink)',
                  whiteSpace: 'nowrap',
                }}
              >
                FitnessLife
              </span>
            )}
          </div>
          {mobileHeaderAction}
        </div>

        <nav
          aria-label="Primary navigation"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            padding: '12px',
          }}
        >
          {items.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) => `fl-nav-item ${isActive ? 'fl-nav-item-active' : ''}`}
              style={({ isActive }) => ({
                justifyContent: collapsed ? 'center' : 'flex-start',
                color: isActive ? 'var(--fl-sidebar-ink)' : 'var(--fl-text-secondary)',
                fontWeight: isActive ? 600 : 500,
              })}
            >
              {renderIcon(item.iconName)}
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>
      </div>

      {user && (
        <div
          style={{
            padding: '12px',
            borderTop: '1px solid var(--fl-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {!collapsed && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '4px 8px' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: 'var(--fl-radius-full)',
                  backgroundColor: 'var(--fl-bg-subtle)',
                  border: '1px solid var(--fl-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--fl-sidebar-ink)',
                  flexShrink: 0,
                }}
              >
                {getInitials(user.displayName)}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontSize: '14px',
                    fontWeight: 600,
                    color: 'var(--fl-sidebar-ink)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {user.displayName}
                </div>
                <div
                  style={{
                    fontSize: '12px',
                    color: 'var(--fl-text-muted)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {ROLE_LABELS[user.role]}
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            title="Đăng xuất"
            className="fl-nav-item"
            style={{
              width: '100%',
              background: 'transparent',
              cursor: 'pointer',
              justifyContent: collapsed ? 'center' : 'flex-start',
              color: 'var(--fl-text-secondary)',
              fontSize: '13px',
              fontWeight: 500,
            }}
          >
            <LogOut size={16} aria-hidden="true" />
            {!collapsed && <span>Đăng xuất</span>}
          </button>
        </div>
      )}
    </div>
  );
}

export function Sidebar({ collapsed = false, mobileOpen = false, onCloseMobile }: SidebarProps) {
  return (
    <>
      <aside
        aria-label="Primary navigation"
        className="fl-sidebar-desktop"
        style={{
          width: collapsed ? 'var(--fl-sidebar-collapsed-width)' : 'var(--fl-sidebar-width)',
          flexShrink: 0,
          backgroundColor: 'var(--fl-sidebar-surface)',
          color: 'var(--fl-sidebar-ink)',
          borderRight: '1px solid var(--fl-border)',
          minHeight: '100vh',
          transition: 'width var(--fl-duration-exit) ease-out',
        }}
      >
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column' }}>
          <SidebarContent collapsed={collapsed} />
        </div>
      </aside>

      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu điều hướng"
          onClick={onCloseMobile}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(23, 23, 23, 0.35)',
            zIndex: 60,
            display: 'flex',
          }}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '280px',
              maxWidth: '85vw',
              height: '100%',
              backgroundColor: 'var(--fl-sidebar-surface)',
              borderRight: '1px solid var(--fl-border)',
            }}
          >
            <SidebarContent
              onNavigate={onCloseMobile}
              mobileHeaderAction={
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Đóng menu"
                  style={{
                    padding: '6px',
                    borderRadius: 'var(--fl-radius-sm)',
                    border: '1px solid transparent',
                    background: 'transparent',
                    color: 'var(--fl-text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              }
            />
          </aside>
        </div>
      )}
    </>
  );
}
