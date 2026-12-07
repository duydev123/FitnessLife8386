import { useNavigate } from 'react-router-dom';
import { Button, Card } from '../../components/ui';
import { ROLE_HOME_ROUTES, ROLE_LABELS } from '../../config/roles';
import { useAuth } from '../../hooks/useAuth';
import { ROLES, type UserRole } from '../../types/auth.types';

const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  [ROLES.MEMBER]: 'Membership tier, packages, PT bookings, and check-in history.',
  [ROLES.FRONT_DESK]: 'Member registration, POS checkout, and reception check-in.',
  [ROLES.PERSONAL_TRAINER]: 'Weekly PT schedule, 1-1 sessions, and member ratings.',
  [ROLES.BRANCH_MANAGER]: 'Branch KPIs, staff history, inventory transfers, and invoices.',
  [ROLES.HEADQUARTERS]: 'Multi-branch executive analytics and global catalog.',
  [ROLES.KIOSK]: 'Dedicated touch-friendly member check-in / check-out terminal.',
};

export function LoginPage() {
  const { signInDemo } = useAuth();
  const navigate = useNavigate();

  const handleSelectRole = (role: UserRole) => {
    signInDemo(role, 'CN01');
    navigate(ROLE_HOME_ROUTES[role]);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        backgroundColor: 'var(--fl-bg-canvas)',
      }}
    >
      <div style={{ width: '100%', maxWidth: '880px' }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: 700 }}>
            FitnessLife<span style={{ color: 'var(--fl-secondary)' }}>8386</span>
          </h1>
          <p style={{ margin: '8px 0 0', color: 'var(--fl-text-secondary)' }}>
            Phase 1 Architecture Scaffold — Select a role to preview its layout and route guards
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '16px',
          }}
        >
          {(Object.values(ROLES) as UserRole[]).map((role) => (
            <Card key={role} title={ROLE_LABELS[role]}>
              <p style={{ margin: '0 0 16px', fontSize: '0.875rem', color: 'var(--fl-text-secondary)' }}>
                {ROLE_DESCRIPTIONS[role]}
              </p>
              <Button variant="primary" style={{ width: '100%' }} onClick={() => handleSelectRole(role)}>
                Enter {ROLE_LABELS[role]}
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
