import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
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
  const props = { size: 19 };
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return (parts[0] ?? 'U').slice(0, 2).toUpperCase();
  return `${parts[parts.length - 2]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
}

interface SidebarProps {
  collapsed?: boolean;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

interface SidebarContentProps {
  collapsed?: boolean;
  isMobile?: boolean;
  onNavigate?: () => void;
  mobileHeaderAction?: ReactNode;
}

function SidebarContent({
  collapsed = false,
  isMobile = false,
  onNavigate,
  mobileHeaderAction,
}: SidebarContentProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const items = user ? ROLE_NAVIGATION[user.role] : [];

  const handleSignOut = () => {
    signOut();
    onNavigate?.();
    navigate('/login');
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '16px 12px',
        height: isMobile ? '100%' : '100vh',
        minHeight: isMobile ? '100%' : '100vh',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'space-between',
            gap: '10px',
            padding: '4px 8px 14px',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: 'var(--fl-radius-md)',
                backgroundColor: 'var(--fl-primary)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Dumbbell size={20} />
            </div>
            {!collapsed && (
              <span
                style={{
                  fontWeight: 700,
                  fontSize: '1.2rem',
                  letterSpacing: '-0.025em',
                  color: 'var(--fl-sidebar-ink, #171717)',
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
            padding: '8px 4px',
            flex: 1,
            overflowY: 'auto',
            minHeight: 0,
          }}
        >
          {items.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                justifyContent: collapsed ? 'center' : 'flex-start',
                gap: '12px',
                padding: '11px 14px',
                borderRadius: 'var(--fl-radius-md)',
                fontSize: '0.9375rem',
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

      {user && (
        <div
          style={{
            borderTop: '1px solid var(--fl-border)',
            paddingTop: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            flexShrink: 0,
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
    </div>
  );
}

export function Sidebar({ collapsed = false, mobileOpen = false, onCloseMobile }: SidebarProps) {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mobileOpen) {
      if (previousFocusRef.current) {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
      return;
    }

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile?.();
      }
    };
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        onCloseMobile?.();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileOpen, onCloseMobile]);

  const mobileDrawer =
    mobileOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu điều hướng"
            onClick={onCloseMobile}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(23, 23, 23, 0.45)',
              zIndex: 50,
              display: 'flex',
            }}
          >
            <aside
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'relative',
                zIndex: 51,
                width: '280px',
                maxWidth: '85vw',
                height: '100dvh',
                backgroundColor: 'var(--fl-sidebar-surface, #fafafa)',
                color: 'var(--fl-sidebar-ink, #171717)',
                borderRight: '1px solid var(--fl-border)',
                boxShadow: 'var(--fl-shadow-lg)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <SidebarContent
                isMobile
                onNavigate={onCloseMobile}
                mobileHeaderAction={
                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={onCloseMobile}
                    aria-label="Đóng menu"
                    style={{
                      padding: '8px',
                      borderRadius: 'var(--fl-radius-sm)',
                      border: '1px solid transparent',
                      background: 'transparent',
                      color: 'var(--fl-text-muted)',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                }
              />
            </aside>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <aside
        aria-label="Primary navigation"
        className="fl-sidebar-desktop"
        style={{
          width: collapsed ? 'var(--fl-sidebar-collapsed-width)' : 'var(--fl-sidebar-width)',
          flexShrink: 0,
          backgroundColor: 'var(--fl-sidebar-surface, #fafafa)',
          color: 'var(--fl-sidebar-ink, #171717)',
          borderRight: '1px solid var(--fl-border)',
          minHeight: '100vh',
          position: 'sticky',
          top: 0,
          height: '100vh',
          transition: 'width var(--fl-duration-exit) ease-out',
        }}
      >
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column' }}>
          <SidebarContent collapsed={collapsed} />
        </div>
      </aside>

      {mobileDrawer}
    </>
  );
}
