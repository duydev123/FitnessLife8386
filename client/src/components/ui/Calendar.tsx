export interface CalendarEvent {
  id: string;
  title: string;
  dayLabel: string;
  timeRange: string;
  status?: string;
}

interface CalendarProps {
  events: readonly CalendarEvent[];
  emptyLabel?: string;
}

export function Calendar({ events, emptyLabel = 'No scheduled sessions' }: CalendarProps) {
  if (events.length === 0) {
    return (
      <div style={{ padding: '24px', textAlign: 'center', color: 'var(--fl-text-muted)' }}>
        {emptyLabel}
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: '10px' }}>
      {events.map((ev) => (
        <div
          key={ev.id}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 14px',
            borderRadius: 'var(--fl-radius-md)',
            border: '1px solid var(--fl-border)',
            backgroundColor: 'var(--fl-bg-subtle)',
          }}
        >
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{ev.title}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
              {ev.dayLabel} · {ev.timeRange}
            </div>
          </div>
          {ev.status && (
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--fl-primary)' }}>
              {ev.status}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

