import { Card, Chart, LoadingState, type ChartDatum } from '../../../components/ui';
import { useBranchOverview } from '../context/branchOverviewContextInstance';
import { formatDateTimeVn, formatVnd } from '../utils/formatters';

export function RevenueDailyChartCard() {
  const { overview, overviewLoading } = useBranchOverview();

  const chartData: ChartDatum[] = (overview?.dailyRevenue ?? []).map((pt) => ({
    label: pt.label,
    value: Number((pt.revenue / 1_000_000).toFixed(2)),
    tooltip: `${pt.label}: ${formatVnd(pt.revenue)}`,
  }));

  const rangePill = overview?.period.rangeLabel ? (
    <span
      className="tabular-nums"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '4px 10px',
        borderRadius: 'var(--fl-radius-full)',
        border: '1px solid var(--fl-border)',
        backgroundColor: 'var(--fl-bg-canvas)',
        fontSize: '0.75rem',
        fontWeight: 500,
        color: 'var(--fl-text-secondary)',
        whiteSpace: 'nowrap',
      }}
    >
      {overview.period.rangeLabel}
    </span>
  ) : null;

  return (
    <Card
      title="Doanh thu theo ngày"
      subtitle="Chỉ tính hóa đơn hợp lệ đã thanh toán · Loại trừ hóa đơn đã hủy"
      actions={rangePill}
      style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
    >
      {overviewLoading && !overview ? (
        <LoadingState message="Đang tải biểu đồ doanh thu..." />
      ) : (
        <>
          <Chart
            data={chartData}
            barColor="#18181b"
            height={230}
            yAxisFormatter={(v) => (v === 0 ? '0' : `${v} tr`)}
            emptyMessage="Chưa có dữ liệu doanh thu trong khoảng thời gian này."
          />

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              marginTop: '14px',
              paddingTop: '12px',
              borderTop: '1px solid var(--fl-border)',
              fontSize: '0.75rem',
              color: 'var(--fl-text-muted)',
              flexWrap: 'wrap',
            }}
          >
            <span>
              Tổng hợp lúc {overview ? formatDateTimeVn(overview.generatedAt) : '—'}
            </span>
            <span>Đơn vị: Triệu đồng (đ)</span>
          </div>
        </>
      )}
    </Card>
  );
}
