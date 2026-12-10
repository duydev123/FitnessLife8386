import '../../styles/cal-portal.css';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarPlus,
  Clock,
  CreditCard,
  Dumbbell,
  Search,
} from 'lucide-react';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  Pagination,
} from '../../components/ui';
import {
  type MemberMembershipsPageDto,
  memberPortalApi,
} from '../../services/memberPortalApi';
import { formatIsoDateVn } from '../../utils/formatters';
import {
  EXPIRING_SOON_DAYS,
  getMembershipProgress,
  getMembershipStatusBadge,
  isPtPackageType,
} from '../../utils/membershipStatus';

const PAGE_SIZE = 6;

export function MemberMembershipsPage() {
  const [data, setData] = useState<MemberMembershipsPageDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'exp_asc' | 'exp_desc' | 'purchase_desc'>('exp_asc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    const loadMemberships = async () => {
      try {
        const res = await memberPortalApi.getMemberships({
          search: search.trim() || undefined,
          status: statusFilter,
          category: categoryFilter,
          sort: sortBy,
          page,
          limit: PAGE_SIZE,
        });
        if (active) {
          setData(res.data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Không thể tải danh sách gói tập',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadMemberships();
    return () => {
      active = false;
    };
  }, [search, statusFilter, categoryFilter, sortBy, page, reloadTick]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadTick((t) => t + 1);
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    sortBy !== 'exp_asc';

  function resetFilters() {
    setSearch('');
    setStatusFilter('all');
    setCategoryFilter('all');
    setSortBy('exp_asc');
    setPage(1);
  }

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="cal-portal flex flex-col gap-6 text-zinc-950">
      {/* Page Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-3xl font-bold tracking-tight text-zinc-950">
            Gói tập của tôi
          </h1>
          <p className="mt-1 mb-0 text-base text-zinc-600">
            Theo dõi tất cả gói tập đã đăng ký, thời hạn hiệu lực và số buổi PT khả dụng.
          </p>
        </div>
        <Link to="/member/plans">
          <Button variant="primary" size="sm" className="rounded-xl cal-shadow-btn-primary">
            Khám phá cửa hàng
          </Button>
        </Link>
      </header>

      {/* 3 KPI Cards */}
      <section aria-label="Tổng quan gói tập" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <article className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card flex flex-col gap-2">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Đang hiệu lực</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700">
              <CreditCard size={17} aria-hidden="true" />
            </span>
          </div>
          <div className="tabular-nums text-3xl font-bold tracking-tight text-zinc-950">
            {data?.summary.active ?? 0}
          </div>
          <p className="m-0 text-xs font-medium text-zinc-600">Gói tập đang sử dụng</p>
        </article>

        <article className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card flex flex-col gap-2">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Sắp hết hạn</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 border border-amber-200 text-amber-700">
              <Clock size={17} aria-hidden="true" />
            </span>
          </div>
          <div className="tabular-nums text-3xl font-bold tracking-tight text-zinc-950">
            {data?.summary.expiringSoon ?? 0}
          </div>
          <p className="m-0 text-xs font-medium text-zinc-600">
            Còn hiệu lực ≤ {EXPIRING_SOON_DAYS} ngày
          </p>
        </article>

        <article className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card flex flex-col gap-2">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Buổi PT có thể đặt</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
              <Dumbbell size={17} aria-hidden="true" />
            </span>
          </div>
          <div className="tabular-nums text-3xl font-bold tracking-tight text-zinc-950">
            {data?.summary.totalBookablePtSessions ?? 0} buổi
          </div>
          <p className="m-0 text-xs font-medium text-zinc-600">
            Tổng buổi PT còn lại chưa đặt lịch
          </p>
        </article>
      </section>

      {/* Search, Filter & Sort Toolbar */}
      <section
        aria-label="Tìm kiếm và lọc gói tập"
        className="rounded-2xl border border-zinc-300 bg-white p-4 cal-shadow-card"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-4 relative flex items-center">
            <span aria-hidden="true" className="absolute left-3 text-zinc-500 pointer-events-none">
              <Search size={15} />
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setLoading(true);
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm theo tên gói tập..."
              aria-label="Tìm theo tên gói tập"
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-zinc-300 bg-white text-sm text-zinc-950 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Trạng thái gói tập"
              value={statusFilter}
              onChange={(e) => {
                setLoading(true);
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full h-10 px-3 rounded-xl border border-zinc-300 bg-white text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="Đang hiệu lực">Đang hiệu lực</option>
              <option value="Sắp hết hạn">Sắp hết hạn (≤ {EXPIRING_SOON_DAYS} ngày)</option>
              <option value="Hết hạn">Hết hạn</option>
              <option value="Chờ thanh toán">Chờ thanh toán</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Loại gói"
              value={categoryFilter}
              onChange={(e) => {
                setLoading(true);
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="w-full h-10 px-3 rounded-xl border border-zinc-300 bg-white text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
            >
              <option value="all">Tất cả loại gói</option>
              <option value="Gym">Gym</option>
              <option value="PT 1-1">PT 1-1</option>
              <option value="Yoga">Yoga</option>
              <option value="Spa">Spa</option>
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Sắp xếp"
              value={sortBy}
              onChange={(e) => {
                setLoading(true);
                setSortBy(e.target.value as 'exp_asc' | 'exp_desc' | 'purchase_desc');
                setPage(1);
              }}
              className="w-full h-10 px-3 rounded-xl border border-zinc-300 bg-white text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
            >
              <option value="exp_asc">Hạn sử dụng gần nhất</option>
              <option value="exp_desc">Hạn sử dụng xa nhất</option>
              <option value="purchase_desc">Ngày mua mới nhất</option>
            </select>
          </div>
        </div>
      </section>

      {/* Loading / Error / Empty */}
      {loading && (
        <div className="rounded-2xl border border-zinc-300 bg-white p-6 cal-shadow-card">
          <LoadingState message="Đang tải danh sách gói tập..." />
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-zinc-300 bg-white p-6 cal-shadow-card">
          <ErrorState message={error} onRetry={handleRetry} />
        </div>
      )}

      {!loading && !error && data && data.items.length === 0 && (
        <div className="rounded-2xl border border-zinc-300 bg-white p-8 cal-shadow-card">
          <EmptyState
            title={hasActiveFilters ? 'Không tìm thấy gói tập phù hợp' : 'Bạn chưa có gói tập nào'}
            description={
              hasActiveFilters
                ? 'Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái / loại gói.'
                : 'Khám phá Cửa hàng để đăng ký gói tập Gym, Yoga, Spa hoặc PT 1-1.'
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {hasActiveFilters && (
                  <Button
                    variant="outline"
                    className="rounded-xl cal-shadow-btn-outline"
                    onClick={resetFilters}
                  >
                    Xóa bộ lọc
                  </Button>
                )}
                <Link to="/member/plans">
                  <Button variant="primary" className="rounded-xl cal-shadow-btn-primary">
                    Khám phá cửa hàng
                  </Button>
                </Link>
              </div>
            }
          />
        </div>
      )}

      {/* Package Cards Grid (6 per page) */}
      {!loading && !error && data && data.items.length > 0 && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.items.map((pkg) => {
              const { percent, daysLeft } = getMembershipProgress(pkg.ngayBatDau, pkg.ngayKetThuc);
              const statusBadge = getMembershipStatusBadge(pkg.trangThai, daysLeft);
              const isPt = isPtPackageType(pkg.phanLoaiDichVu) && pkg.soBuoiPTConLai !== null;
              const reservedPt = pkg.soBuoiPTDaDat ?? 0;
              const bookablePt =
                pkg.soBuoiPTCoTheDat ?? Math.max(0, (pkg.soBuoiPTConLai ?? 0) - reservedPt);

              return (
                <article
                  key={pkg.maDangKy}
                  className="rounded-2xl border border-zinc-300 bg-white p-5 cal-shadow-card flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="m-0 text-base font-bold text-zinc-950 truncate">
                            {pkg.tenGoi}
                          </h2>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-zinc-100 border border-zinc-200 text-xs font-medium text-zinc-700">
                            {pkg.phanLoaiDichVu}
                          </span>
                        </div>
                        <p className="m-0 mt-1 text-xs text-zinc-600 tabular-nums">
                          Bắt đầu: {formatIsoDateVn(pkg.ngayBatDau)} · Hết hạn:{' '}
                          {formatIsoDateVn(pkg.ngayKetThuc)}
                        </p>
                      </div>
                      <Badge tone={statusBadge.tone}>{statusBadge.label}</Badge>
                    </div>

                    {/* Time Validity Progress */}
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-xs text-zinc-600">
                        <span>Hiệu lực thời gian ({percent}%)</span>
                        <span className="font-semibold text-zinc-950 tabular-nums">
                          {daysLeft > 0 ? `Còn ${daysLeft} ngày` : 'Đã hết hạn'}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-zinc-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-zinc-950 transition-all"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>

                    {/* PT Session Usage (ONLY for PT packages) */}
                    {isPt && (
                      <div className="pt-3 border-t border-zinc-200 grid grid-cols-3 gap-2 text-xs">
                        <div className="rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-2">
                          <span className="text-zinc-500 block">Buổi còn lại</span>
                          <span className="font-bold text-zinc-950 tabular-nums">
                            {pkg.soBuoiPTConLai} buổi
                          </span>
                        </div>
                        <div className="rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-2">
                          <span className="text-zinc-500 block">Đã đặt</span>
                          <span className="font-bold text-zinc-950 tabular-nums">
                            {reservedPt} buổi
                          </span>
                        </div>
                        <div className="rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-2">
                          <span className="text-zinc-500 block">Có thể đặt</span>
                          <span className="font-bold text-zinc-950 tabular-nums">
                            {bookablePt} buổi
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {isPt && pkg.trangThai === 'Đang hiệu lực' && bookablePt > 0 && (
                    <div className="pt-2 border-t border-zinc-100 flex justify-end">
                      <Link to="/member/pt-booking">
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-xl cal-shadow-btn-outline"
                        >
                          <CalendarPlus size={14} aria-hidden="true" />
                          Đặt lịch PT
                        </Button>
                      </Link>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <div className="rounded-2xl border border-zinc-300 bg-white px-5 py-3.5 cal-shadow-card">
            <Pagination
              page={page - 1}
              pageCount={totalPages}
              onPageChange={(nextZeroBased) => {
                setLoading(true);
                setPage(nextZeroBased + 1);
              }}
              labels={{
                navigation: 'Phân trang gói tập',
                previous: 'Trước',
                next: 'Sau',
                pageOf: (p, cnt) => `Trang ${p} / ${cnt}`,
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}
