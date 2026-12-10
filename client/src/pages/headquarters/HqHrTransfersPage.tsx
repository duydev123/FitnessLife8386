import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Dumbbell,
  Eye,
  History,
  Plus,
  ShieldCheck,
  UserCheck,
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
  HqStaffDetail,
  HqStaffItem,
  HqStaffKpis,
  HqWorkHistoryItem,
} from '../../features/hq/hq.types';
import { ApiClientError } from '../../types/api.types';
import {
  formatDateTimeVn,
  formatIsoDateVn,
  formatVnd,
  toIsoDate,
} from '../../utils/formatters';

type HrTab = 'staff' | 'history';

const PAGE_SIZE = 8;

const PAGINATION_LABELS = {
  navigation: 'Phân trang nhân sự',
  previous: 'Trước',
  next: 'Sau',
  pageOf: (p: number, total: number) => `Trang ${p}/${total}`,
};

export function HqHrTransfersPage() {
  const [tab, setTab] = useState<HrTab>('staff');
  const [branches, setBranches] = useState<HqBranchCatalogItem[]>([]);

  // Staff tab filters
  const [staffSearch, setStaffSearch] = useState('');
  const [staffBranch, setStaffBranch] = useState('all');
  const [staffRole, setStaffRole] = useState('all');
  const [staffPage, setStaffPage] = useState(0);

  // History tab filters
  const [histSearch, setHistSearch] = useState('');
  const [histBranch, setHistBranch] = useState('all');
  const [histFrom, setHistFrom] = useState('');
  const [histTo, setHistTo] = useState('');
  const [histStatus, setHistStatus] = useState<'all' | 'active' | 'ended'>('all');
  const [histPage, setHistPage] = useState(0);

  // Data
  const [kpis, setKpis] = useState<HqStaffKpis>({
    totalStaff: 0,
    trainersCount: 0,
    frontDeskCount: 0,
    managersCount: 0,
  });
  const [staffItems, setStaffItems] = useState<HqStaffItem[]>([]);
  const [staffTotalPages, setStaffTotalPages] = useState(1);
  const [historyItems, setHistoryItems] = useState<HqWorkHistoryItem[]>([]);
  const [histTotalPages, setHistTotalPages] = useState(1);

  const [loadedKey, setLoadedKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const requestKey = [
    tab,
    staffSearch,
    staffBranch,
    staffRole,
    staffPage,
    histSearch,
    histBranch,
    histFrom,
    histTo,
    histStatus,
    histPage,
    reloadNonce,
  ].join('|');
  const loading = loadedKey !== requestKey;

  // Drawers: create, detail/edit, transfer
  const [createOpen, setCreateOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [drawerError, setDrawerError] = useState<string | null>(null);

  const [selectedDetail, setSelectedDetail] = useState<HqStaffDetail | null>(null);
  const [editSalary, setEditSalary] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editAddress, setEditAddress] = useState('');

  const [createForm, setCreateForm] = useState(() => ({
    branchId: 'CN01',
    fullName: '',
    phone: '',
    email: '',
    cccd: '',
    gender: 'Nam' as 'Nam' | 'Nữ',
    birthDate: '1998-01-01',
    address: '',
    role: 'HLV',
    baseSalary: '8000000',
    startDate: toIsoDate(new Date()),
  }));

  const [transferForm, setTransferForm] = useState(() => ({
    staffId: '',
    staffLabel: '',
    currentBranchId: '',
    toBranchId: '',
    newRole: '',
    effectiveDate: toIsoDate(new Date()),
    limitReached: false,
    usedTransfers: 0,
  }));

  useEffect(() => {
    const controller = new AbortController();
    hqApi
      .listBranches({ pageSize: 50, signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) {
          setBranches(res.items);
          const firstActive = res.items.find((b) => b.status === 'Đang hoạt động');
          if (firstActive) {
            setCreateForm((prev) => ({ ...prev, branchId: firstActive.branchId }));
          }
        }
      })
      .catch(() => {
        /* fallback handled by main list */
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      if (tab === 'staff') {
        const res = await hqApi.listStaff({
          search: staffSearch,
          branchId: staffBranch,
          role: staffRole,
          page: staffPage + 1,
          pageSize: PAGE_SIZE,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setKpis(res.kpis);
          setStaffItems(res.items);
          setStaffTotalPages(res.totalPages);
        }
      } else {
        const res = await hqApi.listTransferHistory({
          search: histSearch,
          branchId: histBranch,
          fromDate: histFrom || undefined,
          toDate: histTo || undefined,
          status: histStatus,
          page: histPage + 1,
          pageSize: PAGE_SIZE,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setHistoryItems(res.items);
          setHistTotalPages(res.totalPages);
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
            : 'Không thể tải danh sách nhân sự và lịch sử điều chuyển.',
        );
        setLoadedKey(requestKey);
      });

    return () => controller.abort();
  }, [
    tab,
    staffSearch,
    staffBranch,
    staffRole,
    staffPage,
    histSearch,
    histBranch,
    histFrom,
    histTo,
    histStatus,
    histPage,
    reloadNonce,
    requestKey,
  ]);

  const activeBranches = useMemo(
    () => branches.filter((b) => b.status === 'Đang hoạt động'),
    [branches],
  );

  const openStaffDetail = useCallback(async (row: HqStaffItem) => {
    setDrawerError(null);
    setDetailOpen(true);
    setSelectedDetail(null);
    try {
      const detail = await hqApi.getStaffDetail(row.staffId);
      setSelectedDetail(detail);
      setEditSalary(String(detail.baseSalary));
      setEditPhone(detail.phone);
      setEditEmail(detail.email ?? '');
      setEditAddress(detail.address ?? '');
    } catch (err: unknown) {
      setDrawerError(
        err instanceof ApiClientError ? err.message : 'Không thể tải hồ sơ chi tiết nhân viên.',
      );
    }
  }, []);

  const openTransferDrawer = useCallback(
    (row?: HqStaffItem) => {
      setDrawerError(null);
      const target = row ?? staffItems[0];
      const candidateBranch =
        activeBranches.find((b) => b.branchId !== target?.branchId)?.branchId ?? '';
      setTransferForm({
        staffId: target?.staffId ?? '',
        staffLabel: target ? `${target.fullName} (${target.staffId})` : '',
        currentBranchId: target?.branchId ?? '',
        toBranchId: candidateBranch,
        newRole: target?.role ?? 'HLV',
        effectiveDate: toIsoDate(new Date()),
        limitReached: target?.transferLimitReached ?? false,
        usedTransfers: target?.monthlyTransfers ?? 0,
      });
      setTransferOpen(true);
    },
    [activeBranches, staffItems],
  );

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setDrawerError(null);
    try {
      await hqApi.createStaff({
        branchId: createForm.branchId,
        fullName: createForm.fullName.trim(),
        phone: createForm.phone.trim(),
        email: createForm.email.trim() || null,
        cccd: createForm.cccd.trim(),
        gender: createForm.gender,
        birthDate: createForm.birthDate || null,
        address: createForm.address.trim() || null,
        role: createForm.role,
        baseSalary: Number(createForm.baseSalary),
        startDate: createForm.startDate || undefined,
      });
      setCreateOpen(false);
      setBannerNotice('Đã tiếp nhận nhân sự mới và khởi tạo lịch sử công tác thành công.');
      setReloadNonce((n) => n + 1);
    } catch (err: unknown) {
      setDrawerError(
        err instanceof ApiClientError ? err.message : 'Không thể tạo hồ sơ nhân sự mới.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDetail) return;
    setSubmitting(true);
    setDrawerError(null);
    try {
      const updated = await hqApi.updateStaff(selectedDetail.staffId, {
        phone: editPhone.trim(),
        email: editEmail.trim() || null,
        address: editAddress.trim() || null,
        baseSalary: Number(editSalary),
      });
      setSelectedDetail(updated);
      setBannerNotice(`Đã cập nhật thông tin nhân viên ${updated.fullName} (${updated.staffId}).`);
      setReloadNonce((n) => n + 1);
    } catch (err: unknown) {
      setDrawerError(
        err instanceof ApiClientError ? err.message : 'Không thể cập nhật thông tin nhân viên.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferForm.staffId || !transferForm.toBranchId) {
      setDrawerError('Vui lòng chọn nhân viên và chi nhánh chuyển đến.');
      return;
    }
    setSubmitting(true);
    setDrawerError(null);
    try {
      const res = await hqApi.transferStaff(transferForm.staffId, {
        toBranchId: transferForm.toBranchId,
        newRole: transferForm.newRole || undefined,
        effectiveDate: transferForm.effectiveDate || undefined,
      });
      setTransferOpen(false);
      setBannerNotice(
        res.warning
          ? `Đã điều chuyển ${res.fullName} sang ${res.toBranchId} (${res.monthlyTransfersAfter}/5 lượt tháng này). Lưu ý: ${res.warning}`
          : `Đã điều chuyển ${res.fullName} sang ${res.toBranchId} thành công (${res.monthlyTransfersAfter}/5 lượt tháng này).`,
      );
      setReloadNonce((n) => n + 1);
    } catch (err: unknown) {
      setDrawerError(
        err instanceof ApiClientError ? err.message : 'Không thể thực hiện điều chuyển chi nhánh.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const staffColumns: readonly TableColumn<HqStaffItem>[] = useMemo(
    () => [
      {
        key: 'id',
        header: 'Mã NV',
        render: (r) => <span className="font-mono text-xs font-semibold">{r.staffId}</span>,
      },
      {
        key: 'name',
        header: 'Họ và tên',
        render: (r) => (
          <div>
            <div className="font-medium text-zinc-950">{r.fullName}</div>
            <div className="text-xs text-zinc-500">
              {r.phone} · CCCD {r.cccd}
            </div>
          </div>
        ),
      },
      {
        key: 'role',
        header: 'Chức vụ',
        render: (r) => <Badge tone="info">{r.role}</Badge>,
      },
      {
        key: 'branch',
        header: 'Chi nhánh hiện tại',
        render: (r) => (
          <span>
            <span className="mr-1 font-mono text-xs text-zinc-500">{r.branchId}</span>
            {r.branchName}
          </span>
        ),
      },
      {
        key: 'startDate',
        header: 'Ngày vào làm',
        render: (r) => (
          <span className="tabular-nums">
            {r.startDate ? formatIsoDateVn(r.startDate) : '—'}
          </span>
        ),
      },
      {
        key: 'salary',
        header: 'Lương cơ bản',
        align: 'right',
        render: (r) => <span className="tabular-nums font-medium">{formatVnd(r.baseSalary)}</span>,
      },
      {
        key: 'transfers',
        header: 'Điều chuyển tháng',
        align: 'center',
        render: (r) => (
          <Badge tone={r.transferLimitReached ? 'danger' : r.monthlyTransfers >= 3 ? 'warning' : 'success'}>
            {r.monthlyTransfers}/{r.maxMonthlyTransfers} lượt
          </Badge>
        ),
      },
      {
        key: 'actions',
        header: 'Thao tác',
        align: 'right',
        render: (r) => (
          <div className="inline-flex items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={() => void openStaffDetail(r)}>
              <Eye size={13} />
              Hồ sơ
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={r.transferLimitReached}
              onClick={() => openTransferDrawer(r)}
            >
              <ArrowLeftRight size={13} />
              Điều chuyển
            </Button>
          </div>
        ),
      },
    ],
    [openStaffDetail, openTransferDrawer],
  );

  const historyColumns: readonly TableColumn<HqWorkHistoryItem>[] = useMemo(
    () => [
      {
        key: 'id',
        header: 'Mã lịch sử',
        render: (r) => <span className="font-mono text-xs">{r.historyId}</span>,
      },
      {
        key: 'staff',
        header: 'Nhân viên',
        render: (r) => (
          <div>
            <div className="font-medium">{r.fullName}</div>
            <div className="font-mono text-xs text-zinc-500">{r.staffId}</div>
          </div>
        ),
      },
      {
        key: 'branch',
        header: 'Chi nhánh công tác',
        render: (r) => (
          <span>
            <span className="mr-1 font-mono text-xs text-zinc-500">{r.branchId}</span>
            {r.branchName}
          </span>
        ),
      },
      { key: 'role', header: 'Chức vụ', render: (r) => r.roleAtBranch },
      {
        key: 'start',
        header: 'Từ ngày',
        render: (r) => <span className="tabular-nums">{formatDateTimeVn(r.startDate)}</span>,
      },
      {
        key: 'end',
        header: 'Đến ngày',
        render: (r) => <span className="tabular-nums">{formatDateTimeVn(r.endDate)}</span>,
      },
      {
        key: 'status',
        header: 'Trạng thái',
        render: (r) => (
          <Badge tone={r.status === 'Hiện tại' ? 'success' : 'neutral'}>{r.status}</Badge>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Nhân sự & điều chuyển
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Quản lý hồ sơ nhân sự toàn hệ thống và điều chuyển liên chi nhánh (tối đa 5 lượt/tháng theo CN-23).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => openTransferDrawer()}>
            <ArrowLeftRight size={15} />
            Điều chuyển nhân viên
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setDrawerError(null);
              setCreateOpen(true);
            }}
          >
            <Plus size={15} />
            + Thêm nhân viên
          </Button>
        </div>
      </div>

      {bannerNotice && (
        <div
          role="status"
          className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          {bannerNotice}
        </div>
      )}

      {/* 4 Staff KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Tổng nhân sự</span>
            <Users size={16} />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">{kpis.totalStaff}</div>
        </Card>
        <Card>
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Huấn luyện viên (HLV)</span>
            <Dumbbell size={16} />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">{kpis.trainersCount}</div>
        </Card>
        <Card>
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Lễ tân / NVBH</span>
            <UserCheck size={16} />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">{kpis.frontDeskCount}</div>
        </Card>
        <Card>
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Quản lý chi nhánh</span>
            <ShieldCheck size={16} />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums">{kpis.managersCount}</div>
        </Card>
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center gap-2">
        <Button
          variant={tab === 'staff' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => setTab('staff')}
        >
          <Users size={14} />
          Danh sách nhân viên
        </Button>
        <Button
          variant={tab === 'history' ? 'primary' : 'outline'}
          size="sm"
          onClick={() => setTab('history')}
        >
          <History size={14} />
          Lịch sử điều chuyển
        </Button>
      </div>

      {error && (
        <ErrorState
          message={error}
          retryLabel="Thử lại"
          onRetry={() => setReloadNonce((n) => n + 1)}
        />
      )}

      {/* Tab 1: Staff Directory */}
      {tab === 'staff' && (
        <Card title="Danh sách nhân viên">
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
            <FormField label="Tìm kiếm nhân viên" htmlFor="hr-search">
              <TextInput
                id="hr-search"
                placeholder="Mã NV, họ tên, số điện thoại hoặc CCCD..."
                value={staffSearch}
                onChange={(e) => {
                  setStaffSearch(e.target.value);
                  setStaffPage(0);
                }}
              />
            </FormField>
            <FormField label="Chi nhánh" htmlFor="hr-branch">
              <Select
                id="hr-branch"
                value={staffBranch}
                onChange={(e) => {
                  setStaffBranch(e.target.value);
                  setStaffPage(0);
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
            <FormField label="Chức vụ" htmlFor="hr-role">
              <Select
                id="hr-role"
                value={staffRole}
                onChange={(e) => {
                  setStaffRole(e.target.value);
                  setStaffPage(0);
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
                  setStaffSearch('');
                  setStaffBranch('all');
                  setStaffRole('all');
                  setStaffPage(0);
                }}
              >
                Xóa bộ lọc
              </Button>
            </div>
          </div>

          {loading ? (
            <LoadingState message="Đang tải danh sách nhân sự..." />
          ) : (
            <>
              <DataTable columns={staffColumns} rows={staffItems} rowKey={(r) => r.staffId} />
              <Pagination
                page={staffPage}
                pageCount={staffTotalPages}
                onPageChange={setStaffPage}
                labels={PAGINATION_LABELS}
              />
            </>
          )}
        </Card>
      )}

      {/* Tab 2: Work & Transfer History */}
      {tab === 'history' && (
        <Card title="Lịch sử điều chuyển & công tác">
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-6 sm:items-end">
            <FormField label="Nhân viên" htmlFor="hist-search">
              <TextInput
                id="hist-search"
                placeholder="Nhập mã NV hoặc họ tên..."
                value={histSearch}
                onChange={(e) => {
                  setHistSearch(e.target.value);
                  setHistPage(0);
                }}
              />
            </FormField>
            <FormField label="Chi nhánh" htmlFor="hist-branch">
              <Select
                id="hist-branch"
                value={histBranch}
                onChange={(e) => {
                  setHistBranch(e.target.value);
                  setHistPage(0);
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
            <FormField label="Từ ngày" htmlFor="hist-from">
              <TextInput
                id="hist-from"
                type="date"
                value={histFrom}
                onChange={(e) => {
                  setHistFrom(e.target.value);
                  setHistPage(0);
                }}
              />
            </FormField>
            <FormField label="Đến ngày" htmlFor="hist-to">
              <TextInput
                id="hist-to"
                type="date"
                value={histTo}
                onChange={(e) => {
                  setHistTo(e.target.value);
                  setHistPage(0);
                }}
              />
            </FormField>
            <FormField label="Trạng thái" htmlFor="hist-status">
              <Select
                id="hist-status"
                value={histStatus}
                onChange={(e) => {
                  setHistStatus(e.target.value as 'all' | 'active' | 'ended');
                  setHistPage(0);
                }}
              >
                <option value="all">Tất cả</option>
                <option value="active">Hiện tại</option>
                <option value="ended">Đã kết thúc</option>
              </Select>
            </FormField>
            <div>
              <Button
                variant="outline"
                onClick={() => {
                  setHistSearch('');
                  setHistBranch('all');
                  setHistFrom('');
                  setHistTo('');
                  setHistStatus('all');
                  setHistPage(0);
                }}
              >
                Đặt lại
              </Button>
            </div>
          </div>

          {loading ? (
            <LoadingState message="Đang tải lịch sử công tác..." />
          ) : (
            <>
              <DataTable
                columns={historyColumns}
                rows={historyItems}
                rowKey={(r) => r.historyId}
              />
              <Pagination
                page={histPage}
                pageCount={histTotalPages}
                onPageChange={setHistPage}
                labels={PAGINATION_LABELS}
              />
            </>
          )}
        </Card>
      )}

      {/* Drawer 1: Create Staff */}
      <Drawer
        open={createOpen}
        title="Tiếp nhận nhân viên mới"
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={(e) => void handleCreateStaff(e)} className="space-y-4">
          {drawerError && <ErrorState message={drawerError} />}
          <FormField label="Họ và tên *" htmlFor="nv-name">
            <TextInput
              id="nv-name"
              required
              value={createForm.fullName}
              onChange={(e) => setCreateForm((p) => ({ ...p, fullName: e.target.value }))}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Chi nhánh tiếp nhận *" htmlFor="nv-branch">
              <Select
                id="nv-branch"
                value={createForm.branchId}
                onChange={(e) => setCreateForm((p) => ({ ...p, branchId: e.target.value }))}
              >
                {activeBranches.map((b) => (
                  <option key={b.branchId} value={b.branchId}>
                    {b.branchId} — {b.branchName}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Chức vụ *" htmlFor="nv-role">
              <Select
                id="nv-role"
                value={createForm.role}
                onChange={(e) => setCreateForm((p) => ({ ...p, role: e.target.value }))}
              >
                <option value="HLV">Huấn luyện viên (HLV)</option>
                <option value="Lễ tân">Lễ tân</option>
                <option value="Nhân viên bán hàng">Nhân viên bán hàng</option>
                <option value="Quản lý chi nhánh">Quản lý chi nhánh</option>
              </Select>
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Số điện thoại *" htmlFor="nv-phone">
              <TextInput
                id="nv-phone"
                required
                placeholder="0901234567"
                value={createForm.phone}
                onChange={(e) => setCreateForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </FormField>
            <FormField label="CCCD (12 số) *" htmlFor="nv-cccd">
              <TextInput
                id="nv-cccd"
                required
                maxLength={12}
                placeholder="079098000001"
                value={createForm.cccd}
                onChange={(e) => setCreateForm((p) => ({ ...p, cccd: e.target.value }))}
              />
            </FormField>
          </div>
          <FormField label="Email" htmlFor="nv-email">
            <TextInput
              id="nv-email"
              type="email"
              value={createForm.email}
              onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Giới tính" htmlFor="nv-gender">
              <Select
                id="nv-gender"
                value={createForm.gender}
                onChange={(e) =>
                  setCreateForm((p) => ({ ...p, gender: e.target.value as 'Nam' | 'Nữ' }))
                }
              >
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
              </Select>
            </FormField>
            <FormField label="Ngày sinh" htmlFor="nv-birth">
              <TextInput
                id="nv-birth"
                type="date"
                value={createForm.birthDate}
                onChange={(e) => setCreateForm((p) => ({ ...p, birthDate: e.target.value }))}
              />
            </FormField>
          </div>
          <FormField label="Địa chỉ" htmlFor="nv-addr">
            <TextInput
              id="nv-addr"
              value={createForm.address}
              onChange={(e) => setCreateForm((p) => ({ ...p, address: e.target.value }))}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Mức lương cơ bản (VNĐ) *" htmlFor="nv-salary">
              <TextInput
                id="nv-salary"
                type="number"
                min={0}
                required
                value={createForm.baseSalary}
                onChange={(e) => setCreateForm((p) => ({ ...p, baseSalary: e.target.value }))}
              />
            </FormField>
            <FormField label="Ngày bắt đầu làm việc *" htmlFor="nv-start">
              <TextInput
                id="nv-start"
                type="date"
                required
                value={createForm.startDate}
                onChange={(e) => setCreateForm((p) => ({ ...p, startDate: e.target.value }))}
              />
            </FormField>
          </div>
          <div className="flex items-center justify-end gap-2 pt-3">
            <Button variant="outline" type="button" onClick={() => setCreateOpen(false)}>
              Hủy
            </Button>
            <Button variant="primary" type="submit" loading={submitting}>
              Lưu nhân viên
            </Button>
          </div>
        </form>
      </Drawer>

      {/* Drawer 2: Staff Detail & Edit */}
      <Drawer
        open={detailOpen}
        title="Hồ sơ nhân sự & quá trình công tác"
        onClose={() => setDetailOpen(false)}
      >
        {drawerError && <ErrorState message={drawerError} />}
        {!selectedDetail && !drawerError ? (
          <LoadingState message="Đang tải hồ sơ nhân viên..." />
        ) : selectedDetail ? (
          <div className="space-y-5">
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs space-y-1">
              <div className="text-sm font-bold text-zinc-950">
                {selectedDetail.fullName} ({selectedDetail.staffId})
              </div>
              <div>
                Chức vụ: <strong>{selectedDetail.role}</strong> · Chi nhánh hiện tại:{' '}
                <strong>
                  {selectedDetail.branchId} — {selectedDetail.branchName}
                </strong>
              </div>
              <div>
                Ngày vào làm:{' '}
                <strong>
                  {selectedDetail.startDate ? formatIsoDateVn(selectedDetail.startDate) : '—'}
                </strong>{' '}
                · Điều chuyển tháng này:{' '}
                <strong>
                  {selectedDetail.monthlyTransfers}/{selectedDetail.maxMonthlyTransfers}
                </strong>
              </div>
              {selectedDetail.upcomingPtSessionsAtCurrentBranch > 0 && (
                <div className="text-amber-800 font-medium">
                  Đang có {selectedDetail.upcomingPtSessionsAtCurrentBranch} lịch hẹn PT đã đặt sắp tới.
                </div>
              )}
            </div>

            <form onSubmit={(e) => void handleUpdateStaff(e)} className="space-y-3">
              <FormField label="Số điện thoại" htmlFor="edit-nv-phone">
                <TextInput
                  id="edit-nv-phone"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                />
              </FormField>
              <FormField label="Email" htmlFor="edit-nv-email">
                <TextInput
                  id="edit-nv-email"
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                />
              </FormField>
              <FormField label="Địa chỉ" htmlFor="edit-nv-addr">
                <TextInput
                  id="edit-nv-addr"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                />
              </FormField>
              <FormField label="Mức lương cơ bản (VNĐ)" htmlFor="edit-nv-salary">
                <TextInput
                  id="edit-nv-salary"
                  type="number"
                  min={0}
                  required
                  value={editSalary}
                  onChange={(e) => setEditSalary(e.target.value)}
                />
              </FormField>
              <div className="flex justify-end">
                <Button variant="primary" size="sm" type="submit" loading={submitting}>
                  Cập nhật hồ sơ
                </Button>
              </div>
            </form>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Lịch sử công tác ({selectedDetail.workHistory.length})
              </h4>
              <div className="space-y-2">
                {selectedDetail.workHistory.map((h) => (
                  <div
                    key={h.historyId}
                    className="rounded-lg border border-zinc-200 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span>
                        {h.branchId} — {h.branchName}
                      </span>
                      <Badge tone={h.status === 'Hiện tại' ? 'success' : 'neutral'}>
                        {h.status}
                      </Badge>
                    </div>
                    <div className="mt-1 text-zinc-600">
                      {h.roleAtBranch} · {formatDateTimeVn(h.startDate)} →{' '}
                      {formatDateTimeVn(h.endDate)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </Drawer>

      {/* Drawer 3: Transfer Staff (CN-23) */}
      <Drawer
        open={transferOpen}
        title="Điều chuyển nhân viên liên chi nhánh"
        onClose={() => setTransferOpen(false)}
      >
        <form onSubmit={(e) => void handleConfirmTransfer(e)} className="space-y-4">
          {drawerError && <ErrorState message={drawerError} />}

          <FormField label="Nhân viên điều chuyển *" htmlFor="tr-staff">
            <Select
              id="tr-staff"
              value={transferForm.staffId}
              onChange={(e) => {
                const found = staffItems.find((s) => s.staffId === e.target.value);
                const nextBranch =
                  activeBranches.find((b) => b.branchId !== found?.branchId)?.branchId ?? '';
                setTransferForm((prev) => ({
                  ...prev,
                  staffId: e.target.value,
                  staffLabel: found ? `${found.fullName} (${found.staffId})` : e.target.value,
                  currentBranchId: found?.branchId ?? '',
                  toBranchId: nextBranch,
                  newRole: found?.role ?? prev.newRole,
                  limitReached: found?.transferLimitReached ?? false,
                  usedTransfers: found?.monthlyTransfers ?? 0,
                }));
              }}
            >
              {staffItems.map((s) => (
                <option key={s.staffId} value={s.staffId}>
                  {s.staffId} — {s.fullName} (Hiện tại: {s.branchId} · {s.monthlyTransfers}/5 lượt)
                </option>
              ))}
            </Select>
          </FormField>

          {transferForm.limitReached && (
            <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-800">
              Nhân viên này đã đạt giới hạn tối đa 5/5 lượt điều chuyển trong tháng (CN-23), không thể điều chuyển thêm.
            </div>
          )}

          <FormField label="Chi nhánh chuyển đến *" htmlFor="tr-to-branch">
            <Select
              id="tr-to-branch"
              value={transferForm.toBranchId}
              onChange={(e) => setTransferForm((p) => ({ ...p, toBranchId: e.target.value }))}
            >
              {activeBranches
                .filter((b) => b.branchId !== transferForm.currentBranchId)
                .map((b) => (
                  <option key={b.branchId} value={b.branchId}>
                    {b.branchId} — {b.branchName}
                  </option>
                ))}
            </Select>
          </FormField>

          <FormField label="Chức vụ tại chi nhánh mới *" htmlFor="tr-role">
            <Select
              id="tr-role"
              value={transferForm.newRole}
              onChange={(e) => setTransferForm((p) => ({ ...p, newRole: e.target.value }))}
            >
              <option value="HLV">Huấn luyện viên (HLV)</option>
              <option value="Lễ tân">Lễ tân</option>
              <option value="Nhân viên bán hàng">Nhân viên bán hàng</option>
              <option value="Quản lý chi nhánh">Quản lý chi nhánh</option>
            </Select>
          </FormField>

          <FormField label="Ngày hiệu lực điều chuyển *" htmlFor="tr-date">
            <TextInput
              id="tr-date"
              type="date"
              required
              value={transferForm.effectiveDate}
              onChange={(e) => setTransferForm((p) => ({ ...p, effectiveDate: e.target.value }))}
            />
          </FormField>

          <div className="flex items-center justify-end gap-2 pt-3">
            <Button variant="outline" type="button" onClick={() => setTransferOpen(false)}>
              Hủy
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={transferForm.limitReached}
              loading={submitting}
            >
              Xác nhận điều chuyển
            </Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}
