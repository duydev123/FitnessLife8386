import { Activity, Gauge, LogIn, Wallet } from 'lucide-react';
import { Card } from '../../../components/ui';
import { useBranchOverview } from '../context/branchOverviewContextInstance';
import { formatVnd } from '../utils/formatters';

export function BranchKpiCards() {
  const { overview, overviewLoading } = useBranchOverview();
  const kpis = overview?.kpis;

  const metricStyle = {
    margin: '10px 0 4px',
    fontSize: '1.5rem',
    fontWeight: 700,
    letterSpacing: '-0.02em',
    color: 'var(--fl-text-primary)',
  } as const;

  const captionStyle = {
    margin: 0,
    fontSize: '0.75rem',
    color: 'var(--fl-text-muted)',
  } as const;

  const headerRowStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    fontSize: '0.8125rem',
    fontWeight: 500,
    color: 'var(--fl-text-secondary)',
  } as const;

  const occupancyPct = kpis?.currentOccupancyPct ?? 0;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '16px',
      }}
    >
      {/* 1. Doanh thu tháng */}
      <Card style={{ padding: '18px 20px' }}>
        <div style={headerRowStyle}>
          <span>Doanh thu tháng</span>
          <Wallet size={16} color="var(--fl-text-muted)" />
        </div>
        <div className="tabular-nums" style={metricStyle}>
          {overviewLoading && !kpis ? '—' : formatVnd(kpis?.monthlyRevenue ?? 0)}
        </div>
        <p style={captionStyle}>{kpis?.revenuePeriodLabel ?? 'Tháng hiện tại'}</p>
      </Card>

      {/* 2. Check-in hôm nay */}
      <Card style={{ padding: '18px 20px' }}>
        <div style={headerRowStyle}>
          <span>Check-in hôm nay</span>
          <LogIn size={16} color="var(--fl-text-muted)" />
        </div>
        <div className="tabular-nums" style={metricStyle}>
          {overviewLoading && !kpis ? '—' : `${(kpis?.todayCheckins ?? 0).toLocaleString('vi-VN')} lượt`}
        </div>
        <p style={captionStyle}>Tổng lượt vào trong ngày</p>
      </Card>

      {/* 3. Đang tập luyện */}
      <Card style={{ padding: '18px 20px' }}>
        <div style={headerRowStyle}>
          <span>Đang tập luyện</span>
          <Activity size={16} color="var(--fl-text-muted)" />
        </div>
        <div className="tabular-nums" style={metricStyle}>
          {overviewLoading && !kpis
            ? '—'
            : `${(kpis?.currentlyTraining ?? 0).toLocaleString('vi-VN')} hội viên`}
        </div>
        <p style={captionStyle}>Cập nhật trực tiếp</p>
      </Card>

      {/* 4. Tỷ lệ lấp đầy hiện tại */}
      <Card style={{ padding: '18px 20px' }}>
        <div style={headerRowStyle}>
          <span>Tỷ lệ lấp đầy hiện tại</span>
          <Gauge size={16} color="var(--fl-text-muted)" />
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: '8px',
            margin: '10px 0 8px',
          }}
        >
          <span
            className="tabular-nums"
            style={{
              fontSize: '1.5rem',
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: 'var(--fl-text-primary)',
            }}
          >
            {overviewLoading && !kpis ? '—' : `${occupancyPct}%`}
          </span>
          <span className="tabular-nums" style={captionStyle}>
            {kpis ? `${kpis.currentlyTraining} / ${kpis.capacity} người` : '—'}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={occupancyPct}
          aria-valuemin={0}
          aria-valuemax={100}
          style={{
            width: '100%',
            height: '6px',
            borderRadius: 'var(--fl-radius-full)',
            backgroundColor: 'var(--fl-bg-subtle)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${Math.min(100, Math.max(0, occupancyPct))}%`,
              height: '100%',
              backgroundColor: '#18181b',
              borderRadius: 'var(--fl-radius-full)',
              transition: 'width 200ms ease',
            }}
          />
        </div>
      </Card>
    </div>
  );
}
