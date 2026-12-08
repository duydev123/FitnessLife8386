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
  primary: { bg: 'var(--fl-primary)', color: '#ffffff', border: 'transparent' },
  secondary: { bg: 'var(--fl-secondary)', color: '#ffffff', border: 'transparent' },
  outline: { bg: 'transparent', color: 'var(--fl-text-primary)', border: 'var(--fl-border-strong)' },
  ghost: { bg: 'transparent', color: 'var(--fl-text-secondary)', border: 'transparent' },
  danger: { bg: 'var(--fl-danger)', color: '#ffffff', border: 'transparent' },
};

const SIZE_STYLES: Record<ButtonSize, { padding: string; fontSize: string }> = {
  sm: { padding: '6px 12px', fontSize: '0.8125rem' },
  md: { padding: '8px 16px', fontSize: '0.875rem' },
  lg: { padding: '12px 20px', fontSize: '1rem' },
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  loadingLabel = 'Loading...',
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
        fontSize: s.fontSize,
        fontWeight: 500,
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        opacity: disabled || loading ? 0.6 : 1,
        transition: 'opacity 150ms ease, background-color 150ms ease',
        ...style,
      }}
      {...rest}
    >
      {loading ? loadingLabel : children}
    </button>
  );
}

