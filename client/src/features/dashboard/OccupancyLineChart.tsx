import type { HourlyOccupancy } from './dashboard.types';
import { dashboardCopy as copy } from './dashboard.copy';

interface OccupancyLineChartProps {
  data: readonly HourlyOccupancy[];
}

export function OccupancyLineChart({ data }: OccupancyLineChartProps) {
  const points = data
    .map((row) => {
      const [hour, minute] = row.hourSlot.split(':').map(Number);
      return { hour, minute, rate: Number(row.occupancyRate), members: Number(row.activeMembers) };
    })
    .filter((point) => point.hour >= 6 && point.hour <= 22);
  const width = 400;
  const height = 160;
  const coords = points.map((point) => {
    const minutes = point.hour * 60 + point.minute;
    return {
      ...point,
      x: ((minutes - 6 * 60) / (16 * 60)) * width,
      y: height - (Math.min(100, Math.max(0, point.rate)) / 100) * height,
    };
  });
  const linePath = coords.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  const areaPath = coords.length
    ? `${linePath} L ${coords[coords.length - 1].x} ${height} L ${coords[0].x} ${height} Z`
    : '';

  return (
    <div className="flex items-stretch gap-2 pt-1">
      <div className="flex h-40 flex-col justify-between pr-1 text-right font-mono text-label-sm tabular-nums text-muted" aria-hidden="true">
        <span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span>
      </div>
      <div className="min-w-0 flex-1">
        <svg
          aria-label={copy.occupancyAxisLabel}
          className="h-40 w-full overflow-visible"
          preserveAspectRatio="none"
          role="img"
          viewBox={`0 0 ${width} ${height}`}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((position) => (
            <line
              key={position}
              x1="0"
              x2={width}
              y1={height * position}
              y2={height * position}
              stroke="var(--fl-border)"
              strokeWidth="1"
            />
          ))}
          <line x1="0" x2="0" y1="0" y2={height} stroke="var(--fl-border)" strokeWidth="1" />
          {areaPath && <path d={areaPath} fill="var(--fl-bg-subtle)" />}
          {linePath && <path d={linePath} fill="none" stroke="var(--fl-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
          {coords.map((point) => (
            <circle key={`${point.hour}:${point.minute}`} cx={point.x} cy={point.y} r="3" fill="var(--fl-primary)">
              <title>{`${String(point.hour).padStart(2, '0')}:${String(point.minute).padStart(2, '0')}: ${point.rate}% (${point.members} hội viên)`}</title>
            </circle>
          ))}
        </svg>
        <div className="flex justify-between font-mono text-label-sm tabular-nums text-muted" aria-hidden="true">
          <span>06:00</span><span>10:00</span><span>14:00</span><span>18:00</span><span>22:00</span>
        </div>
      </div>
    </div>
  );
}
