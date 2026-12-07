import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

const TONE_MAP: Record<BadgeTone, { bg: string; text: string }> = {
  neutral: { bg: 'var(--fl-bg-subtle)', text: 'var(--fl-text-secondary)' },
  primary: { bg: 'var(--fl-primary-soft)', text: 'var(--fl-primary-active)' },
  success: { bg: 'var(--fl-success-soft)', text: 'var(--fl-success)' },
  warning: { bg: 'var(--fl-warning-soft)', text: 'var(--fl-warning)' },
  danger: { bg: 'var(--fl-danger-soft)', text: 'var(--fl-danger)' },
  info: { bg: 'var(--fl-info-soft)', text: 'var(--fl-info)' },
};

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  const palette = TONE_MAP[tone];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '2px 10px',
        borderRadius: 'var(--fl-radius-full)',
        backgroundColor: palette.bg,
        color: palette.text,
        fontSize: '0.75rem',
        fontWeight: 600,
      }}
    >
      {children}
    </span>
  );
}

