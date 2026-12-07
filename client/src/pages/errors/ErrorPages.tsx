import { Link } from 'react-router-dom';
import { Button, Card } from '../../components/ui';

export function UnauthorizedPage() {
  return (
    <div style={{ padding: '48px 24px', maxWidth: '520px', margin: '0 auto' }}>
      <Card title="403 — Access Denied" subtitle="Your current role does not have permission to view this page.">
        <Link to="/login">
          <Button variant="primary">Switch Role / Sign In</Button>
        </Link>
      </Card>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div style={{ padding: '48px 24px', maxWidth: '520px', margin: '0 auto' }}>
      <Card title="404 — Page Not Found" subtitle="The requested route does not exist in this application.">
        <Link to="/login">
          <Button variant="outline">Back to Login</Button>
        </Link>
      </Card>
    </div>
  );
}

