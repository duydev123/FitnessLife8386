import { LogOut } from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../ui';

export function KioskLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--fl-bg-dark)',
        color: 'var(--fl-text-inverse)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <header
        style={{
          padding: '16px 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        <div>
          <span style={{ fontWeight: 700, fontSize: '1.25rem' }}>
            FitnessLife<span style={{ color: 'var(--fl-secondary)' }}>8386</span> Kiosk
          </span>
          {user?.branchId && (
            <span className="mono" style={{ marginLeft: '14px', fontSize: '0.875rem', color: '#94a3b8' }}>
              Branch {user.branchId}
            </span>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          style={{ color: '#e2e8f0', borderColor: '#475569' }}
          onClick={() => {
            signOut();
            navigate('/login');
          }}
        >
          <LogOut size={15} />
          Exit Kiosk
        </Button>
      </header>
      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px',
        }}
      >
        <Outlet />
      </main>
    </div>
  );
}
