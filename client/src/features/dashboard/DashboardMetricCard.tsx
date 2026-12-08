import type { ReactNode } from 'react';
import { Card } from '../../components/ui';

interface DashboardMetricCardProps {
  title: string;
  value: string;
  detail: string;
  icon: ReactNode;
  progress?: number;
  supportingValue?: string;
}

export function DashboardMetricCard({
  title,
  value,
  detail,
  icon,
  progress,
  supportingValue,
}: DashboardMetricCardProps) {
  return (
    <Card style={{ padding: 16, borderRadius: 'var(--fl-radius-md)', boxShadow: 'none' }}>
      <div className="flex h-full flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-2">
          <p className="m-0 text-label-md text-muted">{title}</p>
          <span aria-hidden="true" className="shrink-0 text-muted">{icon}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className="m-0 truncate text-headline-md font-semibold tabular-nums text-on-background">{value}</p>
          {supportingValue && <span className="shrink-0 font-mono text-label-sm tabular-nums text-muted">{supportingValue}</span>}
        </div>
        {progress !== undefined ? (
          <div
            aria-label={`${title}: ${value}`}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={Math.min(100, Math.max(0, progress))}
            className="h-1.5 w-full overflow-hidden rounded-full bg-surface"
            role="progressbar"
          >
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
          </div>
        ) : <p className="m-0 text-body-sm text-muted">{detail}</p>}
      </div>
    </Card>
  );
}
