import { useEffect, useState } from 'react';
import { Dumbbell, LogOut } from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Badge, Button } from '../ui';

export function KioskLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const timeLabel = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const dateLabel = now.toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--fl-bg-canvas)',
        color: 'var(--fl-text-primary)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <header
        style={{
          height: '80px',
          padding: '0 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          backgroundColor: 'var(--fl-sidebar-surface)',
          borderBottom: '1px solid var(--fl-border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: 'var(--fl-radius-md)',
              backgroundColor: 'var(--fl-primary)',
              color: 'var(--fl-on-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Dumbbell size={20} aria-hidden="true" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: 600, fontSize: '16px', color: 'var(--fl-sidebar-ink)' }}>
              FitnessLife
            </span>
            <span style={{ fontSize: '13px', color: 'var(--fl-text-muted)' }}>Kiosk tự động</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontWeight: 600, fontSize: '15px', color: 'var(--fl-text-primary)' }}>
                {user?.branchName ?? (user?.branchId ? `Chi nhánh ${user.branchId}` : 'Chi nhánh')}
              </span>
              <Badge tone="success">Đang hoạt động</Badge>
            </div>
            <span className="tabular-nums" style={{ fontSize: '12px', color: 'var(--fl-text-muted)' }}>
              {dateLabel} · {timeLabel}
            </span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              signOut();
              navigate('/login');
            }}
          >
            <LogOut size={14} aria-hidden="true" />
            Thoát Kiosk
          </Button>
        </div>
      </header>

      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px',
          backgroundColor: 'var(--fl-bg-canvas)',
        }}
      >
        <Outlet />
      </main>
    </div>
  );
}
