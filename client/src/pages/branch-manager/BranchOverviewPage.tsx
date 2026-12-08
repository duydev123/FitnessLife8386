import { useCallback, useEffect, useState } from 'react';
import { Activity, Package, RefreshCw, TrendingUp, Users } from 'lucide-react';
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
import { useAuth } from '../../hooks/useAuth';
import { reportsApi, type BranchOverviewReportDto } from '../../services/reportsApi';
import { ApiClientError } from '../../types/api.types';

function formatCurrency(value: number): string {
  return `${Math.round(value).toLocaleString('vi-VN')} ₫`;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

export function BranchOverviewPage() {
  const { user } = useAuth();
  const branchId = user?.branchId ?? 'CN01';

  const [report, setReport] = useState<BranchOverviewReportDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await reportsApi.getBranchOverview(branchId);
      setReport(res.data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Không thể tải tổng quan chi nhánh');
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  if (loading) return <LoadingState message="Đang tải báo cáo chi nhánh..." />;
  if (error || !report) {
    return <ErrorState message={error ?? 'Không có dữ liệu chi nhánh'} onRetry={() => void loadOverview()} />;
  }

  const activeColumns: TableColumn<BranchOverviewReportDto['activeCheckins'][number]>[] = [
    {
      key: 'maHoiVien',
      header: 'Mã hội viên',
      render: (r) => <span className="mono">{r.maHoiVien}</span>,
    },
    { key: 'hoTen', header: 'Họ và tên', render: (r) => <strong>{r.hoTen}</strong> },
    { key: 'maHang', header: 'Hạng thành viên', render: (r) => <Badge tone="neutral">{r.maHang}</Badge> },
    {
      key: 'thoiGianVao',
      header: 'Giờ vào',
      render: (r) => <span className="tabular-nums">{formatTime(r.thoiGianVao)}</span>,
    },
    { key: 'trangThai', header: 'Trạng thái', render: () => <Badge tone="success">Đang tập</Badge> },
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
            Tổng quan chi nhánh
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'var(--fl-text-muted)' }}>
            {report.branch.tenChiNhanh} (<span className="mono">{report.branch.maChiNhanh}</span>) · Giờ mở cửa{' '}
            <span className="tabular-nums">
              {report.branch.gioMoCua.slice(0, 5)} – {report.branch.gioDongCua.slice(0, 5)}
            </span>
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadOverview()}>
          <RefreshCw size={14} aria-hidden="true" />
          Làm mới số liệu
        </Button>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <Card
          title="Hiện diện trực tiếp"
          actions={<Users size={16} color="var(--fl-text-muted)" aria-hidden="true" />}
        >
          <div className="tabular-nums" style={{ fontSize: '24px', lineHeight: '32px', fontWeight: 600 }}>
            {report.branch.activeCheckins}/{report.branch.sucChua}
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--fl-text-muted)' }}>
            Tỷ lệ lấp đầy: {report.branch.occupancyRate}%
          </p>
        </Card>

        <Card
          title="Lượt check-in tháng gần nhất"
          actions={<Activity size={16} color="var(--fl-text-muted)" aria-hidden="true" />}
        >
          <div className="tabular-nums" style={{ fontSize: '24px', lineHeight: '32px', fontWeight: 600 }}>
            {report.kpis.monthlyCheckins.toLocaleString('vi-VN')}
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--fl-text-muted)' }}>
            {report.kpis.uniqueMembersThisMonth.toLocaleString('vi-VN')} hội viên duy nhất
          </p>
        </Card>

        <Card
          title="Doanh thu thực thu tháng"
          actions={<TrendingUp size={16} color="var(--fl-text-muted)" aria-hidden="true" />}
        >
          <div className="tabular-nums" style={{ fontSize: '24px', lineHeight: '32px', fontWeight: 600 }}>
            {formatCurrency(report.kpis.monthlyRevenue)}
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--fl-success)' }}>
            Nguồn: mv_doanh_thu_thang_chinhanh
          </p>
        </Card>

        <Card
          title="Cảnh báo tồn kho thấp"
          actions={<Package size={16} color="var(--fl-text-muted)" aria-hidden="true" />}
        >
          <div className="tabular-nums" style={{ fontSize: '24px', lineHeight: '32px', fontWeight: 600 }}>
            {report.kpis.lowStockCount}
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--fl-text-muted)' }}>
            Sản phẩm dưới ngưỡng cảnh báo
          </p>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
        <Card title="Doanh thu theo tháng" subtitle="Đơn vị: triệu đồng">
          <Chart
            data={report.revenueTrend.map((r) => ({
              label: r.thang,
              value: Math.round(r.doanhThuThucThu / 1_000_000),
            }))}
            unit="M"
          />
        </Card>

        <Card title="Lượt check-in theo tháng" subtitle="Nguồn: mv_thong_ke_checkin_thang">
          <Chart
            data={report.checkinTrend.map((c) => ({
              label: c.thang,
              value: c.soLuotCheckIn,
            }))}
          />
        </Card>
      </div>

      <Card title="Hội viên check-in hôm nay" subtitle="Danh sách đang hiện diện tại chi nhánh">
        <DataTable
          columns={activeColumns}
          rows={report.activeCheckins}
          rowKey={(r) => r.maCheckIn}
          emptyMessage="Hiện chưa có hội viên nào đang check-in."
        />
      </Card>
    </div>
  );
}
