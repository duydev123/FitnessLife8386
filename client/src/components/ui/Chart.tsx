export interface ChartDatum {
  label: string;
  value: number;
}

interface ChartProps {
  data: readonly ChartDatum[];
  unit?: string;
  formatValue?: (value: number) => string;
}

export function Chart({ data, unit = '', formatValue }: ChartProps) {
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px', height: '160px', paddingTop: '12px' }}>
      {data.map((item) => {
        const heightPct = Math.round((item.value / max) * 100);
        return (
          <div
            key={item.label}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '6px',
              height: '100%',
              justifyContent: 'flex-end',
            }}
          >
            <span className="tabular-nums" style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
              {formatValue ? formatValue(item.value) : `${item.value}${unit}`}
            </span>
            <div
              style={{
                width: '100%',
                maxWidth: '40px',
                height: `${Math.max(4, heightPct)}%`,
                backgroundColor: 'var(--fl-primary)',
                borderRadius: '6px 6px 0 0',
              }}
            />
            <span style={{ fontSize: '0.75rem', color: 'var(--fl-text-secondary)' }}>{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}

