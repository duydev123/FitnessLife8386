import { useState } from 'react';

export interface ChartDatum {
  label: string;
  value: number;
  tooltip?: string;
}

interface ChartProps {
  data: readonly ChartDatum[];
  unit?: string;
  formatValue?: (value: number) => string;
}

export function Chart({ data, unit = '', formatValue }: ChartProps) {
  if (data.length === 0) {
    return (
      <div
        style={{
          height: `${height}px`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--fl-text-muted)',
          fontSize: '0.875rem',
        }}
      >
        {emptyMessage}
      </div>
    );
  }

  const svgWidth = 380;
  const svgHeight = height;
  const padLeft = 40;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 28;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const domain =
    xDomainLabels && xDomainLabels.length >= 2
      ? [...xDomainLabels]
      : data.map((d) => d.label);

  const firstHour = Number.parseInt(domain[0]?.split(':')[0] ?? '6', 10);
  const lastHour = Number.parseInt(domain[domain.length - 1]?.split(':')[0] ?? '22', 10);
  const hourSpan = Math.max(1, lastHour - firstHour);

  const getX = (label: string, idx: number): number => {
    if (xDomainLabels && xDomainLabels.length >= 2) {
      const h = Number.parseInt(label.split(':')[0] ?? String(firstHour), 10);
      const ratio = Math.min(1, Math.max(0, (h - firstHour) / hourSpan));
      return padLeft + ratio * plotW;
    }
    if (data.length === 1) return padLeft;
    return padLeft + (idx / (data.length - 1)) * plotW;
  };

  const getY = (val: number): number => {
    const clamped = Math.min(maxValue, Math.max(0, val));
    return padTop + plotH - (clamped / maxValue) * plotH;
  };

  const coords = data.map((d, idx) => ({
    x: getX(d.label, idx),
    y: getY(d.value),
    datum: d,
  }));

  const linePath = coords
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const baselineY = padTop + plotH;
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY} L ${coords[0].x.toFixed(1)} ${baselineY} Z`
      : '';

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        style={{ width: '100%', height: `${height}px`, display: 'block', overflow: 'visible' }}
        role="img"
        aria-label="Area chart"
      >
        {/* Horizontal grid lines */}
        {yAxisTicks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={svgWidth - padRight}
                y2={y}
                stroke="var(--fl-border)"
                strokeWidth={1}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize={10.5}
                fill="var(--fl-text-muted)"
                className="tabular-nums"
              >
                {tick}
                {unit}
              </text>
            </g>
          );
        })}

        {/* Area fill */}
        {coords.length >= 2 && <path d={areaPath} fill={fillColor} />}

        {/* Line stroke */}
        {coords.length >= 2 && (
          <path d={linePath} fill="none" stroke={strokeColor} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        )}

        {/* Data points */}
        {coords.map((pt, idx) => (
          <g
            key={pt.datum.label}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            style={{ cursor: 'pointer' }}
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
              {lbl}
            </text>
          );
        })}
      </svg>

      {hoveredIdx !== null && data[hoveredIdx] && (
        <div
          style={{
            position: 'absolute',
            top: '6px',
            right: '8px',
            backgroundColor: '#18181b',
            color: '#ffffff',
            padding: '5px 10px',
            borderRadius: 'var(--fl-radius-sm)',
            fontSize: '0.75rem',
            fontWeight: 500,
            pointerEvents: 'none',
            boxShadow: 'var(--fl-shadow-md)',
          }}
        >
          {data[hoveredIdx].tooltip ??
            `${data[hoveredIdx].label}: ${data[hoveredIdx].value}${unit}`}
        </div>
      )}
    </div>
  );
}
