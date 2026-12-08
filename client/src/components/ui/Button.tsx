import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingLabel?: string;
  children: ReactNode;
}

const VARIANT_STYLES: Record<ButtonVariant, { bg: string; color: string; border: string }> = {
  primary: { bg: 'var(--fl-primary)', color: 'var(--fl-on-primary)', border: 'transparent' },
  secondary: { bg: 'var(--fl-bg-surface)', color: 'var(--fl-text-primary)', border: 'var(--fl-border)' },
  outline: { bg: 'var(--fl-bg-surface)', color: 'var(--fl-text-primary)', border: 'var(--fl-border)' },
  ghost: { bg: 'transparent', color: 'var(--fl-text-secondary)', border: 'transparent' },
  danger: { bg: 'var(--fl-danger)', color: 'var(--fl-text-inverse)', border: 'transparent' },
};

const SIZE_STYLES: Record<ButtonSize, { padding: string; fontSize: string; minHeight: string }> = {
  sm: { padding: '6px 12px', fontSize: '12px', minHeight: '32px' },
  md: { padding: '8px 16px', fontSize: '14px', minHeight: '38px' },
  lg: { padding: '12px 24px', fontSize: '14px', minHeight: '48px' },
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  loadingLabel = 'Đang xử lý...',
  disabled,
  style,
  children,
  ...rest
}: ButtonProps) {
  const v = VARIANT_STYLES[variant];
  const s = SIZE_STYLES[size];

  return (
    <button
      disabled={disabled || loading}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        borderRadius: 'var(--fl-radius-md)',
        border: `1px solid ${v.border}`,
        backgroundColor: v.bg,
        color: v.color,
        padding: s.padding,
        minHeight: s.minHeight,
        fontSize: s.fontSize,
        fontWeight: 500,
        lineHeight: '20px',
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        opacity: disabled || loading ? 0.45 : 1,
        transition:
          'opacity var(--fl-duration-fast) ease-out, background-color var(--fl-duration-fast) ease-out',
        ...style,
      }}
      {...rest}
    >
      {loading ? loadingLabel : children}
    </button>
  );
}
