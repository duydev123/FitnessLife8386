import { AreaChart, Card, LoadingState, type AreaChartDatum } from '../../../components/ui';
import { useBranchOverview } from '../context/branchOverviewContextInstance';

const X_DOMAIN_HOURS = ['06:00', '10:00', '14:00', '18:00', '22:00'] as const;

export function OccupancyHourlyChartCard() {
  const { overview, overviewLoading } = useBranchOverview();
  const occ = overview?.hourlyOccupancy;

  const areaData: AreaChartDatum[] = (occ?.points ?? []).map((pt) => ({
    label: pt.hour,
    value: pt.occupancyPct,
    tooltip: `${pt.hour}: ${pt.occupancyPct}% (${pt.activeCount} người)`,
  }));

  return (
    <Card
      title="Tỷ lệ lấp đầy theo khung giờ"
      subtitle="Theo từng khung giờ · Không cộng dồn lượt check-in"
      style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
    >
      {overviewLoading && !overview ? (
        <LoadingState message="Đang tải tỷ lệ lấp đầy..." />
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              className="tabular-nums"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '4px 10px',
                borderRadius: 'var(--fl-radius-full)',
                border: '1px solid var(--fl-border)',
                backgroundColor: 'var(--fl-bg-surface)',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--fl-text-primary)',
              }}
            >
              Hôm nay ({occ?.dateLabel ?? '—'})
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              padding: '8px 12px',
              borderRadius: 'var(--fl-radius-md)',
              backgroundColor: 'var(--fl-bg-subtle)',
              fontSize: '0.75rem',
              color: 'var(--fl-text-secondary)',
              flexWrap: 'wrap',
            }}
          >
            <span>Trong ngày hôm nay (tính tới {occ?.asOfTime ?? '—'})</span>
            <span className="tabular-nums" style={{ fontWeight: 600, color: 'var(--fl-text-primary)' }}>
              {occ?.peakHour
                ? `Cao điểm: ${occ.peakOccupancyPct}% lúc ${occ.peakHour}`
                : 'Chưa có lượt tập'}
            </span>
          </div>

          <AreaChart
            data={areaData}
            xDomainLabels={X_DOMAIN_HOURS}
            maxValue={100}
            yAxisTicks={[0, 25, 50, 75, 100]}
            unit="%"
            strokeColor="#18181b"
            fillColor="rgba(24, 24, 27, 0.08)"
            height={195}
            emptyMessage="Chưa có lượt check-in trong ngày hôm nay."
          />
        </>
      )}
    </Card>
  );
}
