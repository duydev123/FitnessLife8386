import type { InputHTMLAttributes, ReactNode } from 'react';

interface FormFieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

export function FormField({ label, htmlFor, error, hint, children }: FormFieldProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <label
        htmlFor={htmlFor}
        style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--fl-text-primary)' }}
      >
        {label}
      </label>
      {children}
      {error ? (
        <span style={{ fontSize: '0.75rem', color: 'var(--fl-danger)' }}>{error}</span>
      ) : hint ? (
        <span style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>{hint}</span>
      ) : null}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      style={{
        width: '100%',
        padding: '8px 12px',
        borderRadius: 'var(--fl-radius-md)',
        border: '1px solid var(--fl-border-strong)',
        backgroundColor: 'var(--fl-bg-surface)',
        color: 'var(--fl-text-primary)',
        fontSize: '0.875rem',
        ...props.style,
      }}
    />
  );
}

