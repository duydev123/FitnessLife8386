import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

export function DashboardLayout() {
  const { user } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="w-full max-w-[100vw] overflow-x-hidden" style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--fl-bg-canvas)' }}>
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />
      <div className="flex-1 min-w-0 w-full max-w-full overflow-x-hidden flex flex-col">
        <Header
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <main className="p-3 sm:p-4 md:p-6 max-w-[1440px] w-full mx-auto min-w-0 overflow-x-hidden">
          <Outlet key={`${user?.role ?? 'anon'}-${user?.branchId ?? 'global'}`} />
        </main>
      </div>
    </div>
  );
}
