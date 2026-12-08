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
  if (data.length === 0) {
    return (
      <div style={{ padding: '24px', textAlign: 'center', fontSize: '13px', color: 'var(--fl-text-muted)' }}>
        Chưa có dữ liệu biểu đồ.
      </div>
    );
  }

  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px', height: '180px', paddingTop: '12px' }}>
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
              minWidth: 0,
            }}
          >
            <span className="tabular-nums" style={{ fontSize: '12px', color: 'var(--fl-text-muted)' }}>
              {formatValue ? formatValue(item.value) : `${item.value.toLocaleString('vi-VN')}${unit}`}
            </span>
            <div
              style={{
                width: '100%',
                maxWidth: '40px',
                height: `${Math.max(4, heightPct)}%`,
                backgroundColor: 'var(--fl-primary)',
                borderRadius: 'var(--fl-radius-sm) var(--fl-radius-sm) 0 0',
                transition: 'height var(--fl-duration-enter) ease-out',
              }}
            />
            <span
              style={{
                fontSize: '12px',
                color: 'var(--fl-text-secondary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '100%',
              }}
            >
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
