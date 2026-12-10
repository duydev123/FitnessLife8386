import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Building2,
  Download,
  Dumbbell,
  Eye,
  Receipt,
  Users,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Drawer,
  ErrorState,
  FormField,
  LoadingState,
  Pagination,
  Select,
  TextInput,
  type TableColumn,
} from '../../components/ui';
import { hqApi } from '../../features/hq/hq.api';
import type {
  HqBranchCatalogItem,
  HqBranchPayrollAllocation,
  HqPayrollCommissionRecord,
  HqPayrollOverviewResponse,
  HqPayrollStaffDetail,
  HqPayrollStaffRow,
} from '../../features/hq/hq.types';
import { ApiClientError } from '../../types/api.types';
import { formatDateTimeVn, formatIsoDateVn, formatVnd } from '../../utils/formatters';

type PayrollTab = 'summary' | 'commissions' | 'branches';

const PAGE_SIZE = 8;

const PAGINATION_LABELS = {
  navigation: 'Phân trang bảng lương',
  previous: 'Trước',
  next: 'Sau',
  pageOf: (p: number, total: number) => `Trang ${p}/${total}`,
};

export function HqPayrollPage() {
  const [tab, setTab] = useState<PayrollTab>('summary');
  const [branches, setBranches] = useState<HqBranchCatalogItem[]>([]);

  // Shared period filters
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [half, setHalf] = useState<'full' | 'h1' | 'h2'>('full');
  const [branchId, setBranchId] = useState('all');

  // Summary filters
  const [role, setRole] = useState('all');
  const [search, setSearch] = useState('');
  const [summaryPage, setSummaryPage] = useState(0);

  // Commission filters
  const [trainerSearch, setTrainerSearch] = useState('');
  const [commStatus, setCommStatus] = useState<'all' | 'eligible' | 'ineligible'>('all');
  const [commPage, setCommPage] = useState(0);

  // Data
  const [overview, setOverview] = useState<HqPayrollOverviewResponse | null>(null);
  const [commissions, setCommissions] = useState<HqPayrollCommissionRecord[]>([]);
  const [commTotalPages, setCommTotalPages] = useState(1);

  const [loadedKey, setLoadedKey] = useState('');
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const requestKey = [
    tab,
    month,
    year,
    half,
    branchId,
    role,
    search,
    summaryPage,
    trainerSearch,
    commStatus,
    commPage,
    reloadNonce,
  ].join('|');
  const loading = loadedKey !== requestKey;

  // Detail Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [staffDetail, setStaffDetail] = useState<HqPayrollStaffDetail | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    hqApi
      .listBranches({ pageSize: 50, signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) setBranches(res.items);
      })
      .catch(() => {
        /* ignore */
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      const ovPromise = hqApi.getPayrollOverview({
        month,
        year,
        half,
        branchId,
        role,
        search,
        page: summaryPage + 1,
        pageSize: PAGE_SIZE,
        signal: controller.signal,
      });

      if (tab === 'commissions') {
        const [ov, cm] = await Promise.all([
          ovPromise,
          hqApi.listPayrollCommissions({
            month,
            year,
            half,
            branchId,
            trainerSearch,
            status: commStatus,
            page: commPage + 1,
            pageSize: PAGE_SIZE,
            signal: controller.signal,
          }),
        ]);
        if (!controller.signal.aborted) {
          setOverview(ov);
          setCommissions(cm.items);
          setCommTotalPages(cm.totalPages);
        }
      } else {
        const ov = await ovPromise;
        if (!controller.signal.aborted) {
          setOverview(ov);
        }
      }
    };

    load()
      .then(() => {
        if (!controller.signal.aborted) {
          setError(null);
          setLoadedKey(requestKey);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : 'Không thể tải dữ liệu bảng lương và hoa hồng PT.',
        );
        setLoadedKey(requestKey);
      });

    return () => controller.abort();
  }, [
    tab,
    month,
    year,
    half,
    branchId,
    role,
    search,
    summaryPage,
    trainerSearch,
    commStatus,
    commPage,
    reloadNonce,
    requestKey,
  ]);

  const openStaffDetailDrawer = useCallback(
    async (staffId: string) => {
      setDrawerOpen(true);
      setStaffDetail(null);
      setDetailError(null);
      try {
        const res = await hqApi.getPayrollStaffDetail(staffId, { month, year, half });
        setStaffDetail(res);
      } catch (err: unknown) {
        setDetailError(
          err instanceof ApiClientError
            ? err.message
            : 'Không thể tải phiếu lương chi tiết của nhân sự.',
        );
      }
    },
    [half, month, year],
  );

  const handleExportCsv = async (type: 'summary' | 'commissions' | 'branches') => {
    setExporting(true);
    setError(null);
    try {
      await hqApi.downloadPayrollCsv({ type, month, year, half, branchId });
    } catch (err: unknown) {
      setError(err instanceof ApiClientError ? err.message : 'Không thể xuất tệp CSV.');
    } finally {
      setExporting(false);
    }
  };

  const summaryColumns: readonly TableColumn<HqPayrollStaffRow>[] = useMemo(
    () => [
      {
        key: 'id',
        header: 'Mã NV',
        render: (r) => <span className="font-mono text-xs font-semibold">{r.staffId}</span>,
      },
      {
        key: 'name',
        header: 'Nhân sự',
        render: (r) => (
          <div>
            <div className="font-medium text-zinc-950">{r.fullName}</div>
            <div className="text-xs text-zinc-500">{r.role}</div>
          </div>
        ),
      },
      {
        key: 'branch',
        header: 'Chi nhánh hiện tại',
        render: (r) => (
          <span>
            <span className="mr-1 font-mono text-xs text-zinc-500">{r.currentBranchId}</span>
            {r.currentBranchName}
          </span>
        ),
      },
      {
        key: 'base',
        header: 'Lương cơ bản kỳ',
        align: 'right',
        render: (r) => <span className="tabular-nums">{formatVnd(r.baseSalary)}</span>,
      },
      {
        key: 'sessions',
        header: 'Số buổi PT',
        align: 'right',
        render: (r) => <span className="tabular-nums">{r.completedSessions}</span>,
      },
      {
        key: 'comm',
        header: 'Hoa hồng PT',
        align: 'right',
        render: (r) => <span className="tabular-nums">{formatVnd(r.ptCommission)}</span>,
      },
      {
        key: 'total',
        header: 'Tổng thu nhập',
        align: 'right',
        render: (r) => (
          <span className="font-bold tabular-nums text-zinc-950">{formatVnd(r.totalIncome)}</span>
        ),
      },
      {
        key: 'actions',
        header: 'Thao tác',
        align: 'right',
        render: (r) => (
          <Button
            variant="outline"
            size="sm"
            onClick={() => void openStaffDetailDrawer(r.staffId)}
          >
            <Eye size={13} />
            Chi tiết
          </Button>
        ),
      },
    ],
    [openStaffDetailDrawer],
  );

  const commissionColumns: readonly TableColumn<HqPayrollCommissionRecord>[] = useMemo(
    () => [
      {
        key: 'id',
        header: 'Mã lịch hẹn',
        render: (r) => <span className="font-mono text-xs">{r.appointmentId}</span>,
      },
      {
        key: 'trainer',
        header: 'Huấn luyện viên',
        render: (r) => (
          <div>
            <div className="font-medium">{r.trainerName}</div>
            <div className="font-mono text-xs text-zinc-500">{r.trainerId}</div>
          </div>
        ),
      },
      {
        key: 'member',
        header: 'Hội viên',
        render: (r) => (
          <div>
            <div>{r.memberName}</div>
            <div className="font-mono text-xs text-zinc-500">{r.memberId}</div>
          </div>
        ),
      },
      {
        key: 'time',
        header: 'Thời gian buổi tập',
        render: (r) => (
          <span className="tabular-nums">
            {formatIsoDateVn(r.sessionDate)} · {r.startTime}–{r.endTime}
          </span>
        ),
      },
      {
        key: 'branch',
        header: 'Chi nhánh phân bổ',
        render: (r) =>
          r.allocatedBranchId ? `${r.allocatedBranchId} — ${r.allocatedBranchName}` : '—',
      },
      {
        key: 'status',
        header: 'Trạng thái',
        render: (r) => (
          <Badge tone={r.reconcileStatus === 'Đã đối chiếu' ? 'success' : 'neutral'}>
            {r.reconcileStatus === 'Đã đối chiếu'
              ? 'Được tính hoa hồng'
              : `Không tính (${r.appointmentStatus})`}
          </Badge>
        ),
      },
      {
        key: 'amount',
        header: 'Hoa hồng',
        align: 'right',
        render: (r) => (
          <span className="font-semibold tabular-nums">{formatVnd(r.commissionAmount)}</span>
        ),
      },
    ],
    [],
  );

  const branchPayrollColumns: readonly TableColumn<HqBranchPayrollAllocation>[] = useMemo(
    () => [
      {
        key: 'code',
        header: 'Mã chi nhánh',
        render: (r) => <span className="font-mono text-xs font-semibold">{r.branchId}</span>,
      },
      { key: 'name', header: 'Tên chi nhánh', render: (r) => r.branchName },
      {
        key: 'staff',
        header: 'Nhân sự phân bổ',
        align: 'right',
        render: (r) => <span className="tabular-nums">{r.staffCount}</span>,
      },
      {
        key: 'base',
        header: 'Lương cơ bản phân bổ',
        align: 'right',
        render: (r) => <span className="tabular-nums">{formatVnd(r.allocatedBaseSalary)}</span>,
      },
      {
        key: 'sessions',
        header: 'Số buổi PT hoàn thành',
        align: 'right',
        render: (r) => <span className="tabular-nums">{r.ptSessionsCount}</span>,
      },
      {
        key: 'comm',
        header: 'Hoa hồng PT phân bổ',
        align: 'right',
        render: (r) => <span className="tabular-nums">{formatVnd(r.allocatedPtCommission)}</span>,
      },
      {
        key: 'total',
        header: 'Tổng quỹ lương chi nhánh',
        align: 'right',
        render: (r) => (
          <span className="font-bold tabular-nums text-zinc-950">
            {formatVnd(r.totalBranchPayroll)}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      {/* Header & CSV Exports (UIDEC-07: dynamic calculation & CSV export only, no persisted lock/close action) */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Lương & hoa hồng PT
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Tính lương cơ bản theo thời gian công tác thực tế và phân bổ hoa hồng PT động theo chi nhánh tại thời điểm buổi tập.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={exporting}
            onClick={() => void handleExportCsv('summary')}
          >
            <Download size={14} />
            Tổng hợp lương (CSV)
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={exporting}
            onClick={() => void handleExportCsv('commissions')}
          >
            <Download size={14} />
            Chi tiết hoa hồng PT (CSV)
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={exporting}
            onClick={() => void handleExportCsv('branches')}
          >
            <Download size={14} />
            Quỹ lương chi nhánh (CSV)
          </Button>
        </div>
      </div>

      {/* Period & Branch Filter Bar */}
      <Card>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <FormField label="Tháng" htmlFor="pay-month">
            <Select
              id="pay-month"
              value={String(month)}
              onChange={(e) => {
                setMonth(Number(e.target.value));
                setSummaryPage(0);
                setCommPage(0);
              }}
            >
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                <option key={m} value={String(m)}>
                  Tháng {String(m).padStart(2, '0')}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Năm" htmlFor="pay-year">
            <Select
              id="pay-year"
              value={String(year)}
              onChange={(e) => {
                setYear(Number(e.target.value));
                setSummaryPage(0);
                setCommPage(0);
              }}
            >
              {[year - 1, year, year + 1].map((y) => (
                <option key={y} value={String(y)}>
                  Năm {y}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Khoảng thời gian" htmlFor="pay-half">
            <Select
              id="pay-half"
              value={half}
              onChange={(e) => {
                setHalf(e.target.value as 'full' | 'h1' | 'h2');
                setSummaryPage(0);
                setCommPage(0);
              }}
            >
              <option value="full">Cả tháng</option>
              <option value="h1">Nửa đầu tháng (01–15)</option>
              <option value="h2">Nửa cuối tháng (16–cuối tháng)</option>
            </Select>
          </FormField>

          <FormField label="Chi nhánh" htmlFor="pay-branch">
            <Select
              id="pay-branch"
              value={branchId}
              onChange={(e) => {
                setBranchId(e.target.value);
                setSummaryPage(0);
                setCommPage(0);
              }}
            >
              <option value="all">Tất cả chi nhánh</option>
              {branches.map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchId} — {b.branchName}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
      </Card>

      {error && (
        <ErrorState
          message={error}
          retryLabel="Thử lại"
          onRetry={() => setReloadNonce((n) => n + 1)}
        />
      )}

      {/* 4 Payroll KPIs */}
      {overview && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card>
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Tổng quỹ lương ({overview.period.label})</span>
              <Receipt size={16} />
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums text-zinc-950">
              {formatVnd(overview.kpis.totalPayroll)}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Lương cơ bản phân bổ</span>
              <Banknote size={16} />
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums">
              {formatVnd(overview.kpis.totalBaseSalary)}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Tổng hoa hồng PT</span>
              <Dumbbell size={16} />
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums">
              {formatVnd(overview.kpis.totalPtCommission)}
            </div>
            <div className="mt-1 text-xs text-zinc-500">
              Đơn giá: {formatVnd(overview.period.commissionRate)}/buổi
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Nhân sự & Buổi PT hoàn thành</span>
              <Users size={16} />
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums">
              {overview.kpis.staffCount} NV · {overview.kpis.completedPtSessions} buổi
            </div>
          </Card>
        </div>
      )}

      {/* 3 Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={tab === 'summary' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => setTab('summary')}
        >
          <Receipt size={14} />
          Tổng hợp lương
        </Button>
        <Button
          variant={tab === 'commissions' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => setTab('commissions')}
        >
          <Dumbbell size={14} />
          Chi tiết hoa hồng PT
        </Button>
        <Button
          variant={tab === 'branches' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => setTab('branches')}
        >
          <Building2 size={14} />
          Phân bổ theo chi nhánh
        </Button>
      </div>

      {/* Tab 1: Payroll Summary */}
      {tab === 'summary' && (
        <Card title="Bảng tổng hợp lương nhân sự">
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
            <FormField label="Tìm kiếm nhân viên" htmlFor="pay-staff-search">
              <TextInput
                id="pay-staff-search"
                placeholder="Nhập mã nhân viên hoặc họ tên..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSummaryPage(0);
                }}
              />
            </FormField>
            <FormField label="Chức vụ" htmlFor="pay-role">
              <Select
                id="pay-role"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value);
                  setSummaryPage(0);
                }}
              >
                <option value="all">Tất cả chức vụ</option>
                <option value="Huấn luyện viên">Huấn luyện viên</option>
                <option value="Lễ tân / NVBH">Lễ tân / NVBH</option>
                <option value="Quản lý chi nhánh">Quản lý chi nhánh</option>
              </Select>
            </FormField>
            <div>
              <Button
                variant="outline"
                onClick={() => {
                  setSearch('');
                  setRole('all');
                  setSummaryPage(0);
                }}
              >
                Xóa bộ lọc
              </Button>
            </div>
          </div>

          {loading || !overview ? (
            <LoadingState message="Đang tính toán bảng lương động..." />
          ) : (
            <>
              <DataTable
                columns={summaryColumns}
                rows={overview.summary.items}
                rowKey={(r) => r.staffId}
              />
              <Pagination
                page={summaryPage}
                pageCount={overview.summary.totalPages}
                onPageChange={setSummaryPage}
                labels={PAGINATION_LABELS}
              />
            </>
          )}
        </Card>
      )}

      {/* Tab 2: PT Commission Sessions */}
      {tab === 'commissions' && (
        <Card title="Chi tiết buổi dạy & hoa hồng PT">
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
            <FormField label="Huấn luyện viên" htmlFor="comm-trainer-search">
              <TextInput
                id="comm-trainer-search"
                placeholder="Tên hoặc mã HLV..."
                value={trainerSearch}
                onChange={(e) => {
                  setTrainerSearch(e.target.value);
                  setCommPage(0);
                }}
              />
            </FormField>
            <FormField label="Điều kiện tính hoa hồng" htmlFor="comm-status">
              <Select
                id="comm-status"
                value={commStatus}
                onChange={(e) => {
                  setCommStatus(e.target.value as 'all' | 'eligible' | 'ineligible');
                  setCommPage(0);
                }}
              >
                <option value="all">Tất cả buổi tập</option>
                <option value="eligible">Được tính hoa hồng (Đã hoàn thành)</option>
                <option value="ineligible">Không tính hoa hồng (Hủy / Chưa hoàn thành)</option>
              </Select>
            </FormField>
            <div>
              <Button
                variant="outline"
                onClick={() => {
                  setTrainerSearch('');
                  setCommStatus('all');
                  setCommPage(0);
                }}
              >
                Xóa bộ lọc
              </Button>
            </div>
          </div>

          {loading ? (
            <LoadingState message="Đang tải dữ liệu buổi dạy PT..." />
          ) : (
            <>
              <DataTable
                columns={commissionColumns}
                rows={commissions}
                rowKey={(r) => r.appointmentId}
              />
              <Pagination
                page={commPage}
                pageCount={commTotalPages}
                onPageChange={setCommPage}
                labels={PAGINATION_LABELS}
              />
            </>
          )}
        </Card>
      )}

      {/* Tab 3: Branch Payroll Allocations */}
      {tab === 'branches' && (
        <Card
          title="Phân bổ quỹ lương theo chi nhánh"
          subtitle="Lương cơ bản được chia theo số ngày công tác tại từng chi nhánh; hoa hồng PT được hạch toán về chi nhánh nơi HLV làm việc tại thời điểm buổi tập."
        >
          {loading || !overview ? (
            <LoadingState message="Đang tính phân bổ quỹ lương 12 chi nhánh..." />
          ) : (
            <DataTable
              columns={branchPayrollColumns}
              rows={overview.branchAllocations}
              rowKey={(r) => r.branchId}
            />
          )}
        </Card>
      )}

      {/* Staff Payroll Detail Drawer */}
      <Drawer
        open={drawerOpen}
        title="Chi tiết thu nhập & phân bổ chi nhánh"
        onClose={() => setDrawerOpen(false)}
      >
        {detailError && <ErrorState message={detailError} />}
        {!staffDetail && !detailError ? (
          <LoadingState message="Đang tải chi tiết phiếu lương..." />
        ) : staffDetail ? (
          <div className="space-y-5">
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs space-y-1">
              <div className="text-sm font-bold text-zinc-950">
                {staffDetail.fullName} ({staffDetail.staffId})
              </div>
              <div>
                Chức vụ: <strong>{staffDetail.role}</strong> · Kỳ:{' '}
                <strong>{staffDetail.period.label}</strong>
              </div>
              <div className="pt-1 text-sm font-bold text-emerald-800">
                Tổng thu nhập: {formatVnd(staffDetail.totalIncome)}
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Phân bổ lương cơ bản theo ngày công tác
              </h4>
              <div className="space-y-2">
                {staffDetail.workHistoryInPeriod.map((w) => (
                  <div
                    key={w.historyId}
                    className="rounded-lg border border-zinc-200 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span>
                        {w.branchId} — {w.branchName} ({w.daysInPeriod} ngày)
                      </span>
                      <span className="tabular-nums">{formatVnd(w.allocatedBaseSalary)}</span>
                    </div>
                    <div className="mt-1 text-zinc-500">
                      {w.roleAtBranch} · {formatDateTimeVn(w.startDate)} →{' '}
                      {formatDateTimeVn(w.endDate)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {staffDetail.commissionByBranch.length > 0 && (
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Hoa hồng PT theo chi nhánh ({staffDetail.completedSessions} buổi)
                </h4>
                <div className="space-y-2">
                  {staffDetail.commissionByBranch.map((c) => (
                    <div
                      key={c.branchId}
                      className="flex items-center justify-between rounded-lg border border-zinc-200 p-2.5 text-xs"
                    >
                      <span>
                        <strong>
                          {c.branchId} — {c.branchName}
                        </strong>{' '}
                        ({c.sessionsCount} buổi)
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatVnd(c.commissionAmount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
