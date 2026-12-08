import { useCallback, useEffect, useState } from 'react';
import { Building2, RefreshCw, TrendingUp, Users, Wallet } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Chart,
  DataTable,
  ErrorState,
  LoadingState,
  type TableColumn,
} from '../../components/ui';
import { reportsApi, type HqOverviewReportDto } from '../../services/reportsApi';
import { ApiClientError } from '../../types/api.types';

function formatCurrency(value: number): string {
  return `${Math.round(value).toLocaleString('vi-VN')} ₫`;
}

export function HqOverviewPage() {
  const [report, setReport] = useState<HqOverviewReportDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshingMv, setRefreshingMv] = useState(false);
  const [refreshMsg, setRefreshMsg] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await reportsApi.getHqOverview();
      setReport(res.data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Không thể tải báo cáo toàn hệ thống');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function handleRefreshMv() {
    setRefreshingMv(true);
    setRefreshMsg(null);
    try {
      const res = await reportsApi.refreshMaterializedViews();
      setRefreshMsg(
        `Đã làm mới ${res.data.refreshedViews.length} materialized view trong ${res.data.durationMs} ms`,
      );
      await loadOverview();
    } catch (err) {
      setRefreshMsg(
        err instanceof ApiClientError ? err.message : 'Không thể làm mới materialized view',
      );
    } finally {
      setRefreshingMv(false);
    }
  }

  if (loading) return <LoadingState message="Đang tải báo cáo điều hành HQ..." />;
  if (error || !report) {
    return <ErrorState message={error ?? 'Không có dữ liệu HQ'} onRetry={() => void loadOverview()} />;
  }

  const totalRev = Math.max(1, report.kpis.monthlyRevenue);
  const leaderboardColumns: TableColumn<HqOverviewReportDto['branchLeaderboard'][number]>[] = [
    {
      key: 'rank',
      header: 'Xếp hạng',
      render: (r) => (
        <span className="tabular-nums">
          #{report.branchLeaderboard.findIndex((b) => b.maChiNhanh === r.maChiNhanh) + 1}
        </span>
      ),
    },
    {
      key: 'maChiNhanh',
      header: 'Mã chi nhánh',
      render: (r) => <span className="mono">{r.maChiNhanh}</span>,
    },
    { key: 'tenChiNhanh', header: 'Tên chi nhánh', render: (r) => <strong>{r.tenChiNhanh}</strong> },
    {
      key: 'occupancy',
      header: 'Hiện diện',
      align: 'right',
      render: (r) => (
        <span className="tabular-nums">
          {r.activeCheckins}/{r.sucChua} ({r.occupancyRate}%)
        </span>
      ),
    },
    {
      key: 'monthlyCheckins',
      header: 'Lượt check-in',
      align: 'right',
      render: (r) => <span className="tabular-nums">{r.monthlyCheckins.toLocaleString('vi-VN')}</span>,
    },
    {
      key: 'monthlyRevenue',
      header: 'Doanh thu',
      align: 'right',
      render: (r) => <strong className="tabular-nums">{formatCurrency(r.monthlyRevenue)}</strong>,
    },
    {
      key: 'share',
      header: 'Tỷ trọng doanh thu',
      align: 'right',
      render: (r) => (
        <Badge tone="neutral">{((r.monthlyRevenue / totalRev) * 100).toFixed(1)}%</Badge>
      ),
    },
  ];

  return (
    <div style={{ display: 'grid', gap: '24px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: '24px',
              lineHeight: '32px',
              letterSpacing: '-0.5px',
              fontWeight: 600,
            }}
          >
            Tổng quan toàn hệ thống
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'var(--fl-text-muted)' }}>
            Điều hành {report.kpis.activeBranches}/{report.kpis.totalBranches} chi nhánh đang hoạt động
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          {refreshMsg && <Badge tone="neutral">{refreshMsg}</Badge>}
          <Button variant="outline" size="sm" loading={refreshingMv} onClick={() => void handleRefreshMv()}>
            <RefreshCw size={14} aria-hidden="true" />
            Làm mới Materialized Views
          </Button>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <Card
          title="Doanh thu tháng toàn hệ thống"
          actions={<TrendingUp size={16} color="var(--fl-text-muted)" aria-hidden="true" />}
        >
          <div className="tabular-nums" style={{ fontSize: '24px', lineHeight: '32px', fontWeight: 600 }}>
            {formatCurrency(report.kpis.monthlyRevenue)}
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--fl-text-muted)' }}>
            Tổng thực thu tháng gần nhất
          </p>
        </Card>

        <Card
          title="Lượt check-in tháng"
          actions={<Users size={16} color="var(--fl-text-muted)" aria-hidden="true" />}
        >
          <div className="tabular-nums" style={{ fontSize: '24px', lineHeight: '32px', fontWeight: 600 }}>
            {report.kpis.monthlyCheckins.toLocaleString('vi-VN')}
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--fl-text-muted)' }}>
            {report.kpis.totalMembers.toLocaleString('vi-VN')} tổng hội viên
          </p>
        </Card>

        <Card
          title="Công suất hiện tại"
          actions={<Building2 size={16} color="var(--fl-text-muted)" aria-hidden="true" />}
        >
          <div className="tabular-nums" style={{ fontSize: '24px', lineHeight: '32px', fontWeight: 600 }}>
            {report.kpis.totalActiveOccupancy}/{report.kpis.totalCapacity}
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--fl-text-muted)' }}>
            Lấp đầy toàn hệ thống: {report.kpis.systemOccupancyRate}%
          </p>
        </Card>

        <Card
          title="Cơ cấu kênh doanh thu"
          actions={<Wallet size={16} color="var(--fl-text-muted)" aria-hidden="true" />}
        >
          <div style={{ display: 'grid', gap: '6px' }}>
            {report.channelSplit.map((c) => (
              <div key={c.kenhLap} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <span style={{ color: 'var(--fl-text-secondary)' }}>{c.kenhLap}</span>
                <strong className="tabular-nums">{formatCurrency(c.doanhThuThucThu)}</strong>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title="So sánh doanh thu chi nhánh" subtitle="Đơn vị: triệu đồng">
        <Chart
          data={report.branchLeaderboard.map((b) => ({
            label: b.maChiNhanh,
            value: Math.round(b.monthlyRevenue / 1_000_000),
          }))}
          unit="M"
        />
      </Card>

      <Card title="Chi tiết doanh thu các chi nhánh">
        <DataTable
          columns={leaderboardColumns}
          rows={report.branchLeaderboard}
          rowKey={(r) => r.maChiNhanh}
          emptyMessage="Chưa có dữ liệu doanh thu chi nhánh."
        />
      </Card>
    </div>
  );
}
