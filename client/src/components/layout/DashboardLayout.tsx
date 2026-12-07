import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Breadcrumb } from './Breadcrumb';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

export function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--fl-bg-canvas)' }}>
      <Sidebar collapsed={sidebarCollapsed} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Header
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
        />
        <main style={{ padding: '24px', maxWidth: '1440px', width: '100%', margin: '0 auto' }}>
          <Breadcrumb />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
