import '../../../styles/cal-portal.css';
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  RotateCcw,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Badge,
  DataTable,
  ErrorState,
  type TableColumn,
} from '../../../components/ui';
import { formatIsoDateVn } from '../../../utils/formatters';
import type { MemberListItem } from '../types';
import { MemberDetailDrawer } from './components/MemberDetailDrawer';
import { RegisterMemberModal } from './components/RegisterMemberModal';
import { FrontDeskMembersProvider } from './FrontDeskMembersContext';
import { useFrontDeskMembers } from './frontDeskMembersContextInstance';

function renderTierPill(tierName: string) {
  if (tierName === 'Platinum') {
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold text-white border border-zinc-950 cal-shadow-btn-primary">
        Platinum
      </span>
    );
  }
  if (tierName === 'Gold') {
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-amber-100 text-amber-900 border border-amber-400">
        Gold
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-zinc-100 text-zinc-800 border border-zinc-300">
      {tierName}
    </span>
  );
}

function FrontDeskMembersContent() {
  const {
    data,
    loading,
    error,
    search,
    tier,
    packageStatus,
    registeredRange,
    page,
    pageSize,
    setSearch,
    setTier,
    setPackageStatus,
    setRegisteredRange,
    setPage,
    resetFilters,
    refresh,
    registerModalOpen,
    setRegisterModalOpen,
    openDetail,
  } = useFrontDeskMembers();

  const kpis = data?.kpis;
  const rows = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const startRec = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRec = Math.min(total, page * pageSize);

  const columns: readonly TableColumn<MemberListItem>[] = [
    {
      key: 'memberId',
      header: 'Mã hội viên',
      render: (r) => <span className="mono" style={{ fontSize: '0.8125rem' }}>{r.memberId}</span>,
    },
    {
      key: 'fullName',
      header: 'Họ và tên',
      render: (r) => <span style={{ fontWeight: 600 }}>{r.fullName}</span>,
    },
    {
      key: 'phone',
      header: 'Số điện thoại',
      render: (r) => <span className="tabular-nums">{r.phone}</span>,
    },
    {
      key: 'tierName',
      header: 'Hạng thành viên',
      render: (r) => renderTierPill(r.tierName),
    },
    {
      key: 'registeredDate',
      header: 'Ngày đăng ký',
      render: (r) => <span className="tabular-nums">{formatIsoDateVn(r.registeredDate)}</span>,
    },
    {
      key: 'packageStatus',
      header: 'Trạng thái gói tập',
      render: (r) => {
        if (r.packageStatus === 'active') return <Badge tone="success">Đang hiệu lực</Badge>;
        if (r.packageStatus === 'expiring') return <Badge tone="warning">Sắp hết hạn</Badge>;
        if (r.packageStatus === 'expired') return <Badge tone="danger">Hết hạn</Badge>;
        return <Badge tone="neutral">Chưa có gói tập</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (r) => (
        <button
          type="button"
          className="inline-flex items-center justify-center h-9 px-3.5 rounded-lg border border-zinc-300 bg-white text-zinc-950 text-sm font-semibold hover:bg-zinc-100 hover:border-zinc-950 transition cal-shadow-btn-outline"
          onClick={() => openDetail(r.memberId)}
        >
          Xem hồ sơ
        </button>
      ),
    },
  ];

  return (
    <div className="cal-portal flex flex-col gap-6 text-zinc-950">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="m-0 text-3xl font-bold tracking-tight text-zinc-950">Quản lý hội viên</h1>
          <p className="mt-1.5 mb-0 text-base text-zinc-600">
            Tra cứu, đăng ký và quản lý thông tin hội viên.
          </p>
        </div>

        <button
          type="button"
          className="inline-flex items-center gap-2 h-11 px-5 rounded-xl border border-zinc-950 text-white text-[15px] font-semibold transition active:translate-y-px cal-shadow-btn-primary"
          onClick={() => setRegisterModalOpen(true)}
        >
          <Plus size={17} />
          Đăng ký hội viên
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Tổng số hội viên</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
              <Users size={17} />
            </span>
          </div>
          <div className="mt-3 mb-1 text-4xl font-bold tracking-tight text-zinc-950 tabular-nums">
            {loading && !kpis ? '—' : (kpis?.totalMembers ?? 0).toLocaleString('vi-VN')}
          </div>
          <div className="text-sm font-medium text-zinc-600">Toàn hệ thống FitnessLife</div>
        </div>

        <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Hội viên mới trong tháng</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
              <UserPlus size={17} />
            </span>
          </div>
          <div className="mt-3 mb-1 text-4xl font-bold tracking-tight text-zinc-950 tabular-nums">
            {loading && !kpis ? '—' : (kpis?.newThisMonth ?? 0).toLocaleString('vi-VN')}
          </div>
          <div className="text-sm font-medium text-zinc-600">Tháng hiện tại (Toàn hệ thống)</div>
        </div>

        <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Gói đang hiệu lực</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
              <CheckCircle2 size={17} />
            </span>
          </div>
          <div className="mt-3 mb-1 text-4xl font-bold tracking-tight text-zinc-950 tabular-nums">
            {loading && !kpis ? '—' : (kpis?.activePackages ?? 0).toLocaleString('vi-VN')}
          </div>
          <div className="text-sm font-medium text-zinc-600">Theo dữ liệu hiện tại</div>
        </div>

        <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Sắp hết hạn gói</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 border border-amber-300 text-amber-700">
              <AlertCircle size={17} />
            </span>
          </div>
          <div className="mt-3 mb-1 text-4xl font-bold tracking-tight text-zinc-950 tabular-nums">
            {loading && !kpis ? '—' : (kpis?.expiringSoon ?? 0).toLocaleString('vi-VN')}
          </div>
          <div className="text-sm font-medium text-zinc-600">Cần nhắc gia hạn sớm</div>
        </div>
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[280px]">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-600" />
          <input
            type="search"
            className="h-11 w-full rounded-xl border border-zinc-300 bg-white pl-10 pr-4 text-[15px] font-medium text-zinc-950 placeholder:text-zinc-500 focus:border-zinc-950 focus:outline-none"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mã hội viên, họ tên, SĐT hoặc CCCD..."
            aria-label="Tìm kiếm hội viên"
          />
        </div>

        <select
          value={tier}
          onChange={(e) => setTier(e.target.value)}
          aria-label="Lọc hạng"
          className="h-11 rounded-xl border border-zinc-300 bg-white px-3.5 text-[15px] font-medium text-zinc-950 focus:border-zinc-950 focus:outline-none"
        >
          <option value="all">Hạng: Tất cả</option>
          <option value="UNRANKED">Hạng: Chưa xếp hạng</option>
          <option value="Silver">Hạng: Silver</option>
          <option value="Gold">Hạng: Gold</option>
          <option value="Platinum">Hạng: Platinum</option>
        </select>

        <select
          value={packageStatus}
          onChange={(e) => setPackageStatus(e.target.value)}
          aria-label="Lọc trạng thái gói"
          className="h-11 rounded-xl border border-zinc-300 bg-white px-3.5 text-[15px] font-medium text-zinc-950 focus:border-zinc-950 focus:outline-none"
        >
          <option value="all">Gói tập: Tất cả</option>
          <option value="active">Đang hiệu lực</option>
          <option value="expiring">Sắp hết hạn</option>
          <option value="expired">Hết hạn</option>
          <option value="none">Chưa có gói tập</option>
        </select>

        <select
          value={registeredRange}
          onChange={(e) => setRegisteredRange(e.target.value)}
          aria-label="Lọc ngày đăng ký"
          className="h-11 rounded-xl border border-zinc-300 bg-white px-3.5 text-[15px] font-medium text-zinc-950 focus:border-zinc-950 focus:outline-none"
        >
          <option value="all">Đăng ký: Tất cả</option>
          <option value="this_month">Tháng này</option>
          <option value="last_30_days">30 ngày qua</option>
          <option value="this_year">Năm nay</option>
        </select>

        <button
          type="button"
          className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-zinc-300 bg-white text-[15px] font-semibold text-zinc-950 hover:bg-zinc-100 hover:border-zinc-950 transition cal-shadow-btn-outline"
          onClick={resetFilters}
        >
          <RotateCcw size={15} />
          Xóa bộ lọc
        </button>
      </div>

      {/* Table Card */}
      <div className="overflow-hidden rounded-2xl border border-zinc-300 bg-white cal-shadow-card">
        <div>
          {error ? (
            <div className="p-5">
              <ErrorState message={error} onRetry={refresh} />
            </div>
          ) : (
            <DataTable
              columns={columns}
              rows={rows}
              rowKey={(r) => r.memberId}
              loading={loading && rows.length === 0}
              emptyMessage="Không tìm thấy hội viên phù hợp."
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-300 bg-zinc-50 px-5 py-3.5 text-sm font-medium text-zinc-600">
          <span className="tabular-nums">
            Hiển thị {startRec}–{endRec} trong tổng số {total} hội viên
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              className="h-9 px-3.5 rounded-lg border border-zinc-300 bg-white text-sm font-semibold text-zinc-950 hover:bg-zinc-100 disabled:opacity-40 cal-shadow-btn-outline"
              disabled={page <= 1 || loading}
              onClick={() => setPage(page - 1)}
            >
              Trước
            </button>
            <button
              type="button"
              className="h-9 px-3.5 rounded-lg border border-zinc-300 bg-white text-sm font-semibold text-zinc-950 hover:bg-zinc-100 disabled:opacity-40 cal-shadow-btn-outline"
              disabled={page >= totalPages || loading}
              onClick={() => setPage(page + 1)}
            >
              Sau
            </button>
          </div>
        </div>
      </div>

      <RegisterMemberModal
        open={registerModalOpen}
        onClose={() => setRegisterModalOpen(false)}
        onCreated={() => {
          setRegisterModalOpen(false);
          refresh();
        }}
      />
      <MemberDetailDrawer />
    </div>
  );
}

export function FrontDeskMembersPage() {
  return (
    <FrontDeskMembersProvider>
      <FrontDeskMembersContent />
    </FrontDeskMembersProvider>
  );
}
