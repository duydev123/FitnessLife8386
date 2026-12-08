import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';

interface FormFieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

export function FormField({ label, htmlFor, error, hint, children }: FormFieldProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <label
        htmlFor={htmlFor}
        style={{
          fontSize: '12px',
          lineHeight: '16px',
          fontWeight: 500,
          color: 'var(--fl-text-primary)',
        }}
      >
        {label}
      </label>
      {children}
      {error ? (
        <span role="alert" style={{ fontSize: '13px', lineHeight: '18px', color: 'var(--fl-danger)' }}>
          {error}
        </span>
      ) : hint ? (
        <span style={{ fontSize: '13px', lineHeight: '18px', color: 'var(--fl-text-muted)' }}>
          {hint}
        </span>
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
        border: '1px solid var(--fl-border)',
        backgroundColor: 'var(--fl-bg-surface)',
        color: 'var(--fl-text-primary)',
        fontSize: '14px',
        lineHeight: '20px',
        transition: 'border-color var(--fl-duration-fast) ease-out',
        ...props.style,
      }}
    />
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      style={{
        width: '100%',
        padding: '8px 12px',
        borderRadius: 'var(--fl-radius-md)',
        border: '1px solid var(--fl-border)',
        backgroundColor: 'var(--fl-bg-surface)',
        color: 'var(--fl-text-primary)',
        fontSize: '14px',
        lineHeight: '20px',
        transition: 'border-color var(--fl-duration-fast) ease-out',
        ...props.style,
      }}
    />
  );
}
