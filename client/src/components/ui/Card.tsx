import type { CSSProperties, ReactNode } from 'react';

interface CardProps {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  style?: CSSProperties;
}

export function Card({ title, subtitle, actions, children, style }: CardProps) {
  return (
    <section
      style={{
        backgroundColor: 'var(--fl-bg-surface)',
        border: '1px solid var(--fl-border)',
        borderRadius: 'var(--fl-radius-lg)',
        boxShadow: 'var(--fl-shadow-sm)',
        padding: '20px',
        ...style,
      }}
    >
      {(title || actions) && (
        <header
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <div>
            {title && (
              <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>{title}</h2>
            )}
            {subtitle && (
              <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: 'var(--fl-text-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

