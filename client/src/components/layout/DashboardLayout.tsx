import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Breadcrumb } from './Breadcrumb';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

function isMobileViewport(): boolean {
  return typeof window.matchMedia === 'function'
    && window.matchMedia('(max-width: 767px)').matches;
}

export function DashboardLayout() {
  const { pathname } = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(isMobileViewport);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mediaQuery = window.matchMedia('(max-width: 767px)');
    const handleChange = (event: MediaQueryListEvent) => setIsMobile(event.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const toggleSidebar = () => {
    if (isMobile) {
      setMobileMenuOpen((open) => !open);
      return;
    }
    setSidebarCollapsed((collapsed) => !collapsed);
  };
  const usesStitchPalette = [
    '/branch-manager',
    '/branch-manager/invoices',
    '/branch-manager/inventory',
    '/branch-manager/member-care',
  ].includes(pathname);

  return (
    <div className="fl-dashboard-shell" data-palette={usesStitchPalette ? 'stitch' : undefined}>
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onNavigate={() => setMobileMenuOpen(false)}
      />
      {mobileMenuOpen && (
        <button
          aria-label="Close navigation"
          className="fl-sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          type="button"
        />
      )}
      <div className="fl-dashboard-main">
        <Header
          sidebarCollapsed={isMobile ? !mobileMenuOpen : sidebarCollapsed}
          onToggleSidebar={toggleSidebar}
        />
        <main className="fl-dashboard-content">
          <Breadcrumb />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
