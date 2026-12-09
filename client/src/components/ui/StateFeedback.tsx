import type { ReactNode } from 'react';
import { Button } from './Button';

export function LoadingState({ message = 'Đang tải dữ liệu...' }: { message?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{ padding: '32px', textAlign: 'center', color: 'var(--fl-text-muted)', fontSize: '14px' }}
    >
      {message}
    </div>
  );
}

export function EmptyState({
  title = 'Chưa có dữ liệu',
  description,
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div style={{ padding: '32px', textAlign: 'center' }}>
      <div style={{ fontWeight: 600, fontSize: '15px', color: 'var(--fl-text-primary)' }}>{title}</div>
      {description && (
        <p style={{ margin: '6px 0 14px', fontSize: '13px', color: 'var(--fl-text-muted)' }}>
          {description}
        </p>
      )}
      {action}
    </div>
  );
}

export function ErrorState({
  message = 'Đã xảy ra lỗi khi tải dữ liệu.',
  onRetry,
  retryLabel = 'Retry',
}: {
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div
      role="alert"
      style={{
        padding: '16px 20px',
        borderRadius: 'var(--fl-radius-md)',
        border: '1px solid var(--fl-danger)',
        backgroundColor: 'var(--fl-danger-soft)',
        color: 'var(--fl-on-danger-soft)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
      }}
    >
      <span style={{ fontSize: '14px', fontWeight: 500 }}>{message}</span>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
