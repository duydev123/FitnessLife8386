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
  barColor?: string;
  height?: number;
  yAxisTicks?: readonly number[];
  yAxisFormatter?: (value: number) => string;
  emptyMessage?: string;
}

function buildNiceTicks(maxValue: number, tickCount = 4): number[] {
  if (maxValue <= 0) return [0, 30, 60, 90, 120];
  const rawStep = maxValue / tickCount;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  let niceStep = magnitude;
  if (normalized <= 1) niceStep = 1 * magnitude;
  else if (normalized <= 2) niceStep = 2 * magnitude;
  else if (normalized <= 3) niceStep = 3 * magnitude;
  else if (normalized <= 5) niceStep = 5 * magnitude;
  else niceStep = 10 * magnitude;

  const ticks: number[] = [];
  for (let i = 0; i <= tickCount; i += 1) {
    ticks.push(Math.round(niceStep * i));
  }
  return ticks;
}

export function Chart({
  data,
  unit = '',
  formatValue,
  barColor = 'var(--fl-primary)',
  height = 220,
  yAxisTicks,
  yAxisFormatter,
  emptyMessage = 'Chưa có dữ liệu biểu đồ.',
}: ChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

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

  const maxData = Math.max(0, ...data.map((d) => d.value));
  const ticks = yAxisTicks && yAxisTicks.length > 0 ? [...yAxisTicks] : buildNiceTicks(maxData, 4);
  const yMax = Math.max(1, ticks[ticks.length - 1] ?? maxData);

  const svgWidth = 560;
  const svgHeight = height;
  const padLeft = 52;
  const padRight = 16;
  const padTop = 14;
  const padBottom = 30;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const slotW = plotW / data.length;
  const barW = Math.min(36, Math.max(10, slotW * 0.5));
  const showEveryNthLabel = data.length > 14 ? Math.ceil(data.length / 7) : 1;

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        style={{ width: '100%', height: `${height}px`, display: 'block', overflow: 'visible' }}
        role="img"
        aria-label="Bar chart"
      >
        {Array.from(new Set(ticks)).map((tick) => {
          const y = padTop + plotH - (tick / yMax) * plotH;
          const label = yAxisFormatter
            ? yAxisFormatter(tick)
            : formatValue
              ? formatValue(tick)
              : `${tick}${unit}`;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={svgWidth - padRight}
                y2={y}
                stroke="var(--fl-border)"
                strokeDasharray={tick === 0 ? undefined : '3 3'}
                strokeWidth={1}
              />
              <text
                x={padLeft - 10}
                y={y + 4}
                textAnchor="end"
                fontSize={11}
                fill="var(--fl-text-muted)"
                className="tabular-nums"
              >
                {label}
              </text>
            </g>
          );
        })}

        {data.map((item, idx) => {
          const barH = Math.max(item.value > 0 ? 4 : 0, (item.value / yMax) * plotH);
          const x = padLeft + idx * slotW + (slotW - barW) / 2;
          const y = padTop + plotH - barH;
          const isHovered = hoveredIdx === idx;
          const shouldShowLabel = idx % showEveryNthLabel === 0 || idx === data.length - 1;

          return (
            <g
              key={item.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={6}
                ry={6}
                fill={barColor}
                opacity={hoveredIdx === null || isHovered ? 1 : 0.65}
              />
              {shouldShowLabel && (
                <text
                  x={padLeft + idx * slotW + slotW / 2}
                  y={svgHeight - 8}
                  textAnchor="middle"
                  fontSize={11}
                  fill="var(--fl-text-muted)"
                  className="tabular-nums"
                >
                  {item.label}
                </text>
              )}
            </g>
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
            (formatValue
              ? `${data[hoveredIdx].label}: ${formatValue(data[hoveredIdx].value)}`
              : `${data[hoveredIdx].label}: ${data[hoveredIdx].value.toLocaleString('vi-VN')}${unit}`)}
        </div>
      )}
    </div>
  );
}

export interface AreaChartDatum {
  label: string;
  value: number;
  tooltip?: string;
}

interface AreaChartProps {
  data: readonly AreaChartDatum[];
  xDomainLabels?: readonly string[];
  maxValue?: number;
  yAxisTicks?: readonly number[];
  unit?: string;
  strokeColor?: string;
  fillColor?: string;
  height?: number;
  emptyMessage?: string;
}

export function AreaChart({
  data,
  xDomainLabels,
  maxValue = 100,
  yAxisTicks = [0, 25, 50, 75, 100],
  unit = '%',
  strokeColor = '#18181b',
  fillColor = 'rgba(24, 24, 27, 0.08)',
  height = 200,
  emptyMessage = 'Chưa có dữ liệu khung giờ.',
}: AreaChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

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

        {coords.length >= 2 && <path d={areaPath} fill={fillColor} />}

        {coords.length >= 2 && (
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {coords.map((pt, idx) => (
          <g
            key={pt.datum.label}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            style={{ cursor: 'pointer' }}
          >
            <circle cx={pt.x} cy={pt.y} r={hoveredIdx === idx ? 5 : 3.2} fill={strokeColor} />
            <circle cx={pt.x} cy={pt.y} r={10} fill="transparent" />
          </g>
        ))}

        {domain.map((lbl, idx) => {
          const x =
            xDomainLabels && xDomainLabels.length >= 2
              ? getX(lbl, idx)
              : padLeft + (idx / Math.max(1, domain.length - 1)) * plotW;
          return (
            <text
              key={lbl}
              x={x}
              y={svgHeight - 6}
              textAnchor="middle"
              fontSize={10.5}
              fill="var(--fl-text-muted)"
              className="tabular-nums"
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
