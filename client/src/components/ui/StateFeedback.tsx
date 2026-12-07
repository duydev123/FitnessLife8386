import type { ReactNode } from 'react';
import { Button } from './Button';

export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{ padding: '32px', textAlign: 'center', color: 'var(--fl-text-muted)', fontSize: '0.875rem' }}
    >
      {message}
    </div>
  );
}

export function EmptyState({
  title = 'No data available',
  description,
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div style={{ padding: '32px', textAlign: 'center' }}>
      <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: 'var(--fl-text-primary)' }}>{title}</div>
      {description && (
        <p style={{ margin: '6px 0 14px', fontSize: '0.875rem', color: 'var(--fl-text-muted)' }}>
          {description}
        </p>
      )}
      {action}
    </div>
  );
}

export function ErrorState({
  message = 'Something went wrong while loading this view.',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      style={{
        padding: '20px',
        borderRadius: 'var(--fl-radius-md)',
        backgroundColor: 'var(--fl-danger-soft)',
        color: 'var(--fl-danger)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
      }}
    >
      <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>{message}</span>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

