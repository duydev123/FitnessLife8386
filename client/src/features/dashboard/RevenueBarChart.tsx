import type { RevenuePoint } from './dashboard.types';
import { dashboardCopy as copy } from './dashboard.copy';

interface RevenueBarChartProps {
  data: readonly RevenuePoint[];
  formatValue: (value: number) => string;
}

function dayLabel(value: string): string {
  const [year, month, day] = value.slice(0, 10).split('-');
  return year && month && day ? copy.dayLabel(day, month) : value;
}

export function RevenueBarChart({ data, formatValue }: RevenueBarChartProps) {
  const width = Math.max(380, data.length * 44);
  const height = 220;
  const left = 44;
  const right = 10;
  const top = 8;
  const bottom = 34;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const maxRevenue = Math.max(0, ...data.map((point) => Number(point.revenue)));
  const stepMillions = Math.max(10, Math.ceil(maxRevenue / 1_000_000 / 4 / 10) * 10);
  const maxValue = stepMillions * 4 * 1_000_000;
  const slotWidth = plotWidth / Math.max(data.length, 1);
  const barWidth = Math.min(32, slotWidth * 0.68);

  return (
    <figure className="m-0 overflow-x-auto" aria-label={copy.revenueAxisLabel}>
      <svg
        aria-label={copy.revenueAxisLabel}
        className="block max-w-none"
        height={height}
        role="img"
        viewBox={`0 0 ${width} ${height}`}
        width={width}
      >
        {[4, 3, 2, 1, 0].map((multiple) => {
          const y = top + plotHeight * (1 - multiple / 4);
          return (
            <g key={multiple}>
              <line x1={left} x2={width - right} y1={y} y2={y} stroke="var(--fl-border)" strokeWidth="1" />
              <text
                dominantBaseline="middle"
                fill="var(--fl-text-muted)"
                fontFamily="var(--fl-font-mono)"
                fontSize="11"
                textAnchor="end"
                x={left - 6}
                y={y}
              >
                {multiple === 0 ? '0' : `${stepMillions * multiple} tr`}
              </text>
            </g>
          );
        })}
        <line x1={left} x2={left} y1={top} y2={height - bottom} stroke="var(--fl-border)" strokeWidth="1" />
        <line x1={left} x2={width - right} y1={height - bottom} y2={height - bottom} stroke="var(--fl-border)" strokeWidth="1" />
        {data.map((point, index) => {
          const amount = Number(point.revenue);
          const barHeight = Math.max(0, (amount / maxValue) * plotHeight);
          const center = left + slotWidth * (index + 0.5);
          const label = dayLabel(point.date);
          return (
            <g key={point.date}>
              <rect
                aria-label={`${label}: ${formatValue(amount)}`}
                fill="var(--fl-primary)"
                height={barHeight}
                rx="3"
                tabIndex={0}
                width={barWidth}
                x={center - barWidth / 2}
                y={height - bottom - barHeight}
              >
                <title>{`${label}: ${formatValue(amount)}`}</title>
              </rect>
              <text
                fill="var(--fl-text-secondary)"
                fontFamily="var(--fl-font-mono)"
                fontSize="10"
                textAnchor="middle"
                x={center}
                y={height - 12}
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
