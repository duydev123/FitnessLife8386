import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Banknote,
  Building2,
  Eye,
  Package,
  RefreshCw,
  Users,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Drawer,
  EmptyState,
  ErrorState,
  FormField,
  LoadingState,
  TextInput,
  type TableColumn,
} from '../../components/ui';
import { hqApi } from '../../features/hq/hq.api';
import type {
  HqBranchRevenueItem,
  HqOverviewPeriod,
  HqOverviewResponse,
} from '../../features/hq/hq.types';
import { ApiClientError } from '../../types/api.types';
import { formatIsoDateVn, formatVnd, toIsoDate } from '../../utils/formatters';

const TIER_COLORS: Record<string, string> = {
  UNRANKED: '#94a3b8',
  SILVER: '#64748b',
  GOLD: '#f59e0b',
  PLATINUM: '#0f172a',
};

function defaultCustomDates(): { from: string; to: string } {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  return { from: toIsoDate(first), to: toIsoDate(now) };
}

export function HqOverviewPage() {
  const [initialDates] = useState(defaultCustomDates);
  const [period, setPeriod] = useState<HqOverviewPeriod>('this_month');
  const [draftFrom, setDraftFrom] = useState(() => defaultCustomDates().from);
  const [draftTo, setDraftTo] = useState(() => defaultCustomDates().to);
  const [appliedCustom, setAppliedCustom] = useState(initialDates);
  const [rangeError, setRangeError] = useState<string | null>(null);

  const [data, setData] = useState<HqOverviewResponse | null>(null);
  const [loadedKey, setLoadedKey] = useState('');
  const [refreshingMv, setRefreshingMv] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const requestKey = `${period}|${appliedCustom.from}|${appliedCustom.to}|${reloadNonce}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();

    hqApi
      .getOverview({
        period,
        from: appliedCustom.from,
        to: appliedCustom.to,
        signal: controller.signal,
      })
      .then((res) => {
        if (!controller.signal.aborted) {
          setData(res);
          setError(null);
          setLoadedKey(requestKey);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const msg =
          err instanceof ApiClientError
            ? err.message
            : 'Không thể tải dữ liệu tổng quan toàn hệ thống.';
        setError(msg);
        setLoadedKey(requestKey);
      });

    return () => controller.abort();
  }, [period, appliedCustom.from, appliedCustom.to, reloadNonce, requestKey]);

  const handleApplyCustom = useCallback(() => {
    if (!draftFrom || !draftTo) {
      setRangeError('Vui lòng chọn đầy đủ Từ ngày và Đến ngày.');
      return;
    }
    if (draftFrom > draftTo) {
      setRangeError('Đến ngày phải lớn hơn hoặc bằng Từ ngày.');
      return;
    }
    setRangeError(null);
    setAppliedCustom({ from: draftFrom, to: draftTo });
    setPeriod('custom');
  }, [draftFrom, draftTo]);

  const handleRefreshViews = useCallback(async () => {
    setRefreshingMv(true);
    setError(null);
    try {
      await hqApi.refreshOverviewViews();
      setReloadNonce((n) => n + 1);
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Không thể làm mới Materialized Views báo cáo.',
      );
    } finally {
      setRefreshingMv(false);
    }
  }, []);

  const branchDrawerColumns: readonly TableColumn<HqBranchRevenueItem>[] = useMemo(
    () => [
      {
        key: 'rank',
        header: 'Xếp hạng',
        align: 'center',
        render: (row) => <span className="font-semibold">#{row.rank}</span>,
      },
      {
        key: 'code',
        header: 'Mã chi nhánh',
        render: (row) => <span className="font-mono text-xs">{row.branchId}</span>,
      },
      {
        key: 'name',
        header: 'Tên chi nhánh',
        render: (row) => (
          <div>
            <div className="font-medium">{row.branchName}</div>
            <div className="text-xs text-zinc-500">
              {row.invoiceCount.toLocaleString('vi-VN')} hóa đơn ·{' '}
              {row.checkinCount.toLocaleString('vi-VN')} lượt check-in
            </div>
          </div>
        ),
      },
      {
        key: 'occupancy',
        header: 'Đang tập / Sức chứa',
        align: 'right',
        render: (row) => (
          <span className="tabular-nums">
            {row.currentlyTraining} / {row.capacity}
          </span>
        ),
      },
      {
        key: 'revenue',
        header: 'Doanh thu',
        align: 'right',
        render: (row) => <span className="font-semibold tabular-nums">{formatVnd(row.revenue)}</span>,
      },
      {
        key: 'share',
        header: 'Tỷ trọng doanh thu',
        align: 'right',
        render: (row) => <Badge tone="neutral">{row.revenueSharePct.toFixed(1)}%</Badge>,
      },
    ],
    [],
  );

  const maxBranchRevenue = useMemo(() => {
    if (!data || data.branchRevenues.length === 0) return 1;
    return Math.max(...data.branchRevenues.map((b) => b.revenue), 1);
  }, [data]);

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Header & Period Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-950 break-words">
            Tổng quan toàn hệ thống
          </h1>
          <p className="mt-1 text-sm text-zinc-600 break-words">
            So sánh hiệu quả kinh doanh 12 chi nhánh, phân bổ hạng hội viên và top gói dịch vụ chủ lực.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={period === 'this_month' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => {
              setRangeError(null);
              setPeriod('this_month');
            }}
          >
            Tháng này
          </Button>
          <Button
            variant={period === 'last_month' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => {
              setRangeError(null);
              setPeriod('last_month');
            }}
          >
            Tháng trước
          </Button>
          <Button
            variant={period === 'custom' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setPeriod('custom')}
          >
            Khoảng thời gian tùy chỉnh
          </Button>
          <Button
            variant="outline"
            size="sm"
            loading={refreshingMv}
            loadingLabel="Đang làm mới..."
            onClick={() => void handleRefreshViews()}
          >
            <RefreshCw size={14} />
            Làm mới
          </Button>
        </div>
      </div>

      {/* Custom Date Range Filter */}
      {period === 'custom' && (
        <Card title="Tùy chỉnh kỳ báo cáo">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
            <FormField label="Từ ngày" htmlFor="hq-overview-from">
              <TextInput
                id="hq-overview-from"
                type="date"
                value={draftFrom}
                onChange={(e) => setDraftFrom(e.target.value)}
              />
            </FormField>
            <FormField label="Đến ngày" htmlFor="hq-overview-to" error={rangeError ?? undefined}>
              <TextInput
                id="hq-overview-to"
                type="date"
                value={draftTo}
                onChange={(e) => setDraftTo(e.target.value)}
              />
            </FormField>
            <div>
              <Button variant="primary" onClick={handleApplyCustom}>
                Áp dụng kỳ báo cáo
              </Button>
            </div>
          </div>
        </Card>
      )}

      {error && (
        <ErrorState
          message={error}
          retryLabel="Thử lại"
          onRetry={() => setReloadNonce((n) => n + 1)}
        />
      )}

      {loading && !data ? (
        <LoadingState message="Đang tổng hợp dữ liệu toàn hệ thống..." />
      ) : data ? (
        <>
          {/* Period Metadata Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-xs text-zinc-600">
            <span>
              Kỳ đang xem: <strong className="text-zinc-900">{data.period.label}</strong>
            </span>
            <Badge tone={data.period.source === 'materialized_view' ? 'success' : 'info'}>
              {data.period.source === 'materialized_view'
                ? 'Nguồn: Materialized View (mv_doanh_thu_thang_chinhanh)'
                : 'Nguồn: Truy vấn trực tiếp HOA_DON'}
            </Badge>
          </div>

          {/* 4 System KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 min-w-0">
            <Card>
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-medium uppercase tracking-wide">Tổng doanh thu kỳ</span>
                <Banknote size={18} />
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums text-zinc-950">
                {formatVnd(data.kpis.totalRevenue)}
              </div>
              <div className="mt-1 text-xs text-zinc-500">
                {data.kpis.totalInvoices.toLocaleString('vi-VN')} hóa đơn đã thanh toán
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-medium uppercase tracking-wide">Tổng hội viên</span>
                <Users size={18} />
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums text-zinc-950">
                {data.kpis.totalMembers.toLocaleString('vi-VN')}
              </div>
              <div className="mt-1 text-xs text-zinc-500">
                {data.kpis.rankedMembers.toLocaleString('vi-VN')} đã có hạng ·{' '}
                {data.kpis.unrankedMembers.toLocaleString('vi-VN')} chưa có hạng
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-medium uppercase tracking-wide">Check-in & Lấp đầy</span>
                <Activity size={18} />
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums text-zinc-950">
                {data.kpis.totalCheckins.toLocaleString('vi-VN')}
              </div>
              <div className="mt-1 text-xs text-zinc-500">
                Đang tập: {data.kpis.currentlyTraining}/{data.kpis.totalCapacity} (
                {data.kpis.systemOccupancyPct}%)
              </div>
            </Card>

            <Card>
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-medium uppercase tracking-wide">Quy mô chi nhánh</span>
                <Building2 size={18} />
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums text-zinc-950">
                {data.kpis.activeBranches} / {data.kpis.totalBranches}
              </div>
              <div className="mt-1 text-xs text-zinc-500">
                Tổng sức chứa tối đa {data.kpis.totalCapacity.toLocaleString('vi-VN')} khách
              </div>
            </Card>
          </div>

          {/* Main Grid: 12-Branch Revenue Chart + Tier Distribution */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 min-w-0">
            <div className="lg:col-span-2 min-w-0">
              <Card
                title="So sánh doanh thu chi nhánh"
                subtitle={`Xếp hạng doanh thu thực thu toàn chuỗi (${data.period.rangeLabel})`}
                actions={
                  <Button variant="outline" size="sm" onClick={() => setDrawerOpen(true)}>
                    <Eye size={14} />
                    Xem chi tiết
                  </Button>
                }
              >
                {data.branchRevenues.length === 0 ? (
                  <EmptyState title="Chưa có dữ liệu doanh thu chi nhánh" />
                ) : (
                  <div className="space-y-3">
                    {data.branchRevenues.map((branch) => {
                      const widthPct = Math.max(
                        branch.revenue > 0 ? 3 : 0,
                        Math.round((branch.revenue / maxBranchRevenue) * 100),
                      );
                      return (
                        <div key={branch.branchId} className="space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-zinc-900 min-w-0 break-words">
                              <span className="mr-1.5 inline-block w-5 font-mono text-zinc-500">
                                #{branch.rank}
                              </span>
                              <span className="mr-1.5 font-mono text-zinc-500">
                                {branch.branchId}
                              </span>
                              {branch.branchName}
                            </span>
                            <span className="tabular-nums font-semibold text-zinc-900">
                              {formatVnd(branch.revenue)}{' '}
                              <span className="font-normal text-zinc-500">
                                ({branch.revenueSharePct.toFixed(1)}%)
                              </span>
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">
                            <div
                              className="h-full rounded-full bg-zinc-900 transition-all"
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>

            {/* Tier Distribution including UNRANKED ("Chưa có hạng") */}
            <div className="min-w-0">
              <Card
                title="Phân bổ hạng hội viên"
                subtitle={`Tổng ${data.tierDistribution.totalMembers.toLocaleString('vi-VN')} hội viên (tính theo chi tiêu năm hiện tại)`}
              >
                {/* Stacked horizontal bar */}
                <div
                  className="mb-5 flex h-4 w-full overflow-hidden rounded-full bg-zinc-100"
                  aria-label="Biểu đồ phân bổ hạng hội viên"
                >
                  {data.tierDistribution.items.map((tier) => (
                    <div
                      key={tier.tierCode}
                      title={`${tier.tierName}: ${tier.memberCount.toLocaleString('vi-VN')} (${tier.percentage}%)`}
                      style={{
                        width: `${Math.max(tier.percentage, tier.memberCount > 0 ? 2 : 0)}%`,
                        backgroundColor: TIER_COLORS[tier.tierCode] ?? '#334155',
                      }}
                    />
                  ))}
                </div>

                <div className="space-y-3">
                  {data.tierDistribution.items.map((tier) => (
                    <div
                      key={tier.tierCode}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 px-3 py-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="inline-block h-3 w-3 rounded-full"
                          style={{ backgroundColor: TIER_COLORS[tier.tierCode] ?? '#334155' }}
                        />
                        <div>
                          <div className="flex items-center gap-1.5 text-sm font-semibold text-zinc-900">
                            <Award size={14} className="text-zinc-500" />
                            {tier.tierName}
                          </div>
                          <div className="font-mono text-xs text-zinc-500">{tier.tierCode}</div>
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        <div className="text-sm font-bold text-zinc-950">
                          {tier.memberCount.toLocaleString('vi-VN')}
                        </div>
                        <div className="text-xs text-zinc-500">{tier.percentage.toFixed(1)}%</div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>

          {/* Top 5 Service Packages (6-month window, CN-21) */}
          <Card
            title="Top gói dịch vụ theo doanh thu"
            subtitle={`Top 5 gói dịch vụ bán chạy nhất trong 6 tháng (${formatIsoDateVn(data.topPackages6m.windowFrom)} – ${formatIsoDateVn(data.topPackages6m.windowTo)})`}
          >
            {data.topPackages6m.items.length === 0 ? (
              <EmptyState title="Chưa có dữ liệu doanh thu gói dịch vụ" />
            ) : (
              <div className="space-y-3.5">
                {data.topPackages6m.items.map((pkg) => (
                  <div key={pkg.packageId} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-zinc-900 text-xs font-bold text-white">
                          {pkg.rank}
                        </span>
                        <Package size={15} className="text-zinc-500" />
                        <span className="font-semibold text-zinc-900 min-w-0 break-words">{pkg.packageName}</span>
                        <span className="font-mono text-xs text-zinc-500">({pkg.packageId})</span>
                        <Badge tone="neutral">
                          {pkg.category === 'PT 1-1' ? 'PT' : pkg.category}
                        </Badge>
                      </div>
                      <div className="text-right tabular-nums">
                        <span className="font-bold text-zinc-950">{formatVnd(pkg.revenue)}</span>
                        <span className="ml-2 text-xs text-zinc-500">
                          · {pkg.soldCount.toLocaleString('vi-VN')} lượt mua
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                      <div
                        className="h-full rounded-full bg-emerald-600"
                        style={{ width: `${Math.max(4, pkg.shareOfTopPct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Branch Revenue Detail Drawer */}
          <Drawer
            open={drawerOpen}
            title="Chi tiết doanh thu 12 chi nhánh"
            onClose={() => setDrawerOpen(false)}
          >
            <p className="mb-4 text-xs text-zinc-500">
              Kỳ báo cáo: {data.period.label} · Tổng doanh thu: {formatVnd(data.kpis.totalRevenue)}
            </p>
            <DataTable
              columns={branchDrawerColumns}
              rows={data.branchRevenues}
              rowKey={(r) => r.branchId}
            />
          </Drawer>
        </>
      ) : null}
    </div>
  );
}
