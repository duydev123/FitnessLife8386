import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

const TONE_MAP: Record<BadgeTone, { bg: string; text: string; border: string }> = {
  neutral: { bg: 'var(--fl-bg-subtle)', text: 'var(--fl-text-secondary)', border: 'var(--fl-border)' },
  primary: { bg: 'var(--fl-primary)', text: 'var(--fl-on-primary)', border: 'transparent' },
  success: { bg: 'var(--fl-success-soft)', text: 'var(--fl-on-success-soft)', border: 'transparent' },
  warning: { bg: 'var(--fl-warning-soft)', text: 'var(--fl-on-warning-soft)', border: 'transparent' },
  danger: { bg: 'var(--fl-danger-soft)', text: 'var(--fl-on-danger-soft)', border: 'transparent' },
  info: { bg: 'var(--fl-bg-subtle)', text: 'var(--fl-text-primary)', border: 'var(--fl-border)' },
};

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  const palette = TONE_MAP[tone];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '3px 10px',
        borderRadius: 'var(--fl-radius-full)',
        backgroundColor: palette.bg,
        color: palette.text,
        border: `1px solid ${palette.border}`,
        fontSize: '12px',
        lineHeight: '16px',
        fontWeight: 500,
        minWidth: 0,
        maxWidth: '100%',
        whiteSpace: 'normal',
        overflowWrap: 'anywhere',
      }}
    >
      {children}
    </span>
  );
}
