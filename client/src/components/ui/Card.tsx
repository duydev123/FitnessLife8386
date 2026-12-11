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
        borderRadius: 'var(--fl-radius-md)',
        padding: 'var(--fl-space-xl)',
        minWidth: 0,
        maxWidth: '100%',
        ...style,
      }}
    >
      {(title || actions) && (
        <header
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <div style={{ minWidth: 0, flex: '1 1 auto' }}>
            {title && (
              <h2
                style={{
                  margin: 0,
                  fontSize: '15px',
                  lineHeight: '22px',
                  letterSpacing: '-0.1px',
                  fontWeight: 600,
                  color: 'var(--fl-text-primary)',
                }}
              >
                {title}
              </h2>
            )}
            {subtitle && (
              <p
                style={{
                  margin: '4px 0 0',
                  fontSize: '13px',
                  lineHeight: '18px',
                  color: 'var(--fl-text-muted)',
                }}
              >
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
