import { ErrorState } from '../../components/ui';
import { BranchKpiCards } from './components/BranchKpiCards';
import { OccupancyHourlyChartCard } from './components/OccupancyHourlyChartCard';
import { RevenueDailyChartCard } from './components/RevenueDailyChartCard';
import { TodayCheckinsTableCard } from './components/TodayCheckinsTableCard';
import { BranchOverviewProvider } from './context/BranchOverviewContext';
import { useBranchOverview } from './context/branchOverviewContextInstance';
import type { OverviewPeriod } from './types';
import { formatDateTimeVn } from './utils/formatters';

const PERIOD_OPTIONS: readonly { value: OverviewPeriod; label: string }[] = [
  { value: 'this_month', label: 'Tháng này' },
  { value: 'last_month', label: 'Tháng trước' },
  { value: 'custom', label: 'Khoảng thời gian tùy chỉnh' },
];

function BranchOverviewContent() {
  const {
    period,
    customRange,
    setPeriod,
    setCustomRange,
    overview,
    overviewError,
    refreshOverview,
  } = useBranchOverview();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Page Title & Period Filter */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: '1.5rem',
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: 'var(--fl-text-primary)',
            }}
          >
            Tổng quan chi nhánh
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: 'var(--fl-text-muted)' }}>
            Theo dõi doanh thu, tình hình tập luyện và hoạt động tại chi nhánh
            {overview?.branch.branchName ? ` — ${overview.branch.branchName}` : ''}.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
          <div
            role="tablist"
            aria-label="Chọn khoảng thời gian"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '3px',
              borderRadius: 'var(--fl-radius-md)',
              border: '1px solid var(--fl-border)',
              backgroundColor: 'var(--fl-bg-subtle)',
              gap: '2px',
            }}
          >
            {PERIOD_OPTIONS.map((opt) => {
              const active = period === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPeriod(opt.value)}
                  style={{
                    border: 'none',
                    borderRadius: 'var(--fl-radius-sm)',
                    padding: '6px 12px',
                    fontSize: '0.8125rem',
                    fontWeight: active ? 600 : 500,
                    backgroundColor: active ? 'var(--fl-bg-surface)' : 'transparent',
                    color: active ? 'var(--fl-text-primary)' : 'var(--fl-text-secondary)',
                    boxShadow: active ? 'var(--fl-shadow-sm)' : 'none',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {period === 'custom' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <input
                type="date"
                value={customRange.from}
                max={customRange.to}
                onChange={(e) => setCustomRange({ ...customRange, from: e.target.value })}
                aria-label="Từ ngày"
                style={{
                  padding: '5px 8px',
                  borderRadius: 'var(--fl-radius-sm)',
                  border: '1px solid var(--fl-border)',
                  fontSize: '0.8125rem',
                  backgroundColor: 'var(--fl-bg-surface)',
                }}
              />
              <span style={{ fontSize: '0.8125rem', color: 'var(--fl-text-muted)' }}>đến</span>
              <input
                type="date"
                value={customRange.to}
                min={customRange.from}
                onChange={(e) => setCustomRange({ ...customRange, to: e.target.value })}
                aria-label="Đến ngày"
                style={{
                  padding: '5px 8px',
                  borderRadius: 'var(--fl-radius-sm)',
                  border: '1px solid var(--fl-border)',
                  fontSize: '0.8125rem',
                  backgroundColor: 'var(--fl-bg-surface)',
                }}
              />
            </div>
          )}

          <span className="tabular-nums" style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
            Cập nhật tổng hợp: {overview ? formatDateTimeVn(overview.generatedAt) : '—'}
          </span>
        </div>
      </div>

      {/* Overview Error Banner */}
      {overviewError && (
        <ErrorState message={overviewError} onRetry={() => void refreshOverview()} />
      )}

      {/* 4 KPI Cards */}
      <BranchKpiCards />

      {/* 2 Charts Side-by-Side (60% / 40% on wide screens) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '16px',
        }}
      >
        <RevenueDailyChartCard />
        <OccupancyHourlyChartCard />
      </div>

      {/* Today Check-ins Table */}
      <TodayCheckinsTableCard />
    </div>
  );
}

export function BranchOverviewPage() {
  return (
    <BranchOverviewProvider>
      <BranchOverviewContent />
    </BranchOverviewProvider>
  );
}
