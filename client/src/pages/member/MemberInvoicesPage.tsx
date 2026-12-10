import '../../styles/cal-portal.css';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Receipt,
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
  type MemberHistoryInvoiceDto,
  memberPortalApi,
} from '../../services/memberPortalApi';
import { formatDateTimeVn, formatVnd } from '../../utils/formatters';

const PAGE_SIZE = 10;

function getMonthKey(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${yyyy}-${mm}`;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  if (!y || !m) return monthKey;
  return `Tháng ${m}/${y}`;
}

function getChannelLabel(kenhLap: string): string {
  if (kenhLap === 'Online') return 'Online';
  return kenhLap === 'POS' ? 'Tại quầy (POS)' : kenhLap;
}

function getStatusBadgeProps(status: string): {
  label: string;
  tone: 'success' | 'warning' | 'neutral';
} {
  switch (status) {
    case 'Đã thanh toán':
      return { label: 'Đã thanh toán', tone: 'success' };
    case 'Chưa thanh toán':
      return { label: 'Chờ thanh toán', tone: 'warning' };
    case 'Đã hủy':
      return { label: 'Đã hủy', tone: 'neutral' };
    default:
      return { label: status, tone: 'neutral' };
  }
}

export function MemberInvoicesPage() {
  const [invoices, setInvoices] = useState<MemberHistoryInvoiceDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    const fetchInvoices = async () => {
      try {
        const firstPage = await memberPortalApi.getInvoiceHistory(1, 50);
        const allItems = [...firstPage.data];
        const total = firstPage.meta?.total ?? allItems.length;
        const totalBackendPages = Math.ceil(total / 50);
        for (let nextPage = 2; nextPage <= totalBackendPages; nextPage += 1) {
          const nextRes = await memberPortalApi.getInvoiceHistory(nextPage, 50);
          allItems.push(...nextRes.data);
        }
        if (active) {
          setInvoices(allItems);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Không thể tải danh sách hóa đơn',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchInvoices();
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadTick((t) => t + 1);
  };

  const monthOptions = useMemo(() => {
    const keys = new Set<string>();
    for (const inv of invoices) {
      const k = getMonthKey(inv.ngayLap);
      if (k) keys.add(k);
    }
    return Array.from(keys).sort((a, b) => b.localeCompare(a));
  }, [invoices]);

  const branchOptions = useMemo(() => {
    const branches = new Set<string>();
    for (const inv of invoices) {
      if (inv.tenChiNhanh) branches.add(inv.tenChiNhanh);
    }
    return Array.from(branches).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [invoices]);

  const summary = useMemo(() => {
    let paid = 0;
    let pending = 0;
    for (const inv of invoices) {
      if (inv.trangThai === 'Đã thanh toán') paid += 1;
      else if (inv.trangThai === 'Chưa thanh toán') pending += 1;
    }
    return { total: invoices.length, paid, pending };
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (q) {
        const matchId = inv.maHoaDon.toLowerCase().includes(q);
        const matchItem = inv.itemsSummary.some((s) => s.toLowerCase().includes(q));
        if (!matchId && !matchItem) return false;
      }
      if (statusFilter !== 'all' && inv.trangThai !== statusFilter) return false;
      if (monthFilter !== 'all' && getMonthKey(inv.ngayLap) !== monthFilter) return false;
      if (branchFilter !== 'all' && inv.tenChiNhanh !== branchFilter) return false;
      if (channelFilter !== 'all') {
        const isOnline = inv.kenhLap === 'Online';
        if (channelFilter === 'Online' && !isOnline) return false;
        if (channelFilter === 'POS' && isOnline) return false;
      }
      return true;
    });
  }, [invoices, search, statusFilter, monthFilter, branchFilter, channelFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedInvoices = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredInvoices.slice(start, start + PAGE_SIZE);
  }, [filteredInvoices, safePage]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'all' ||
    monthFilter !== 'all' ||
    branchFilter !== 'all' ||
    channelFilter !== 'all';

  function resetFilters() {
    setSearch('');
    setStatusFilter('all');
    setMonthFilter('all');
    setBranchFilter('all');
    setChannelFilter('all');
    setPage(1);
  }

  return (
    <div className="cal-portal flex flex-col gap-6 text-zinc-950">
      {/* Page Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-3xl font-bold tracking-tight text-zinc-950">
            Hóa đơn của tôi
          </h1>
          <p className="mt-1 mb-0 text-base text-zinc-600">
            Theo dõi và quản lý các giao dịch mua hàng của bạn.
          </p>
        </div>
        <Link to="/member/plans">
          <Button variant="primary" size="sm" className="rounded-xl cal-shadow-btn-primary">
            Mua gói tập / Sản phẩm
          </Button>
        </Link>
      </header>

      {/* 3 KPI Summary Cards */}
      <section
        aria-label="Tổng quan hóa đơn"
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        <article className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card flex flex-col gap-2">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Tổng hóa đơn</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
              <Receipt size={17} aria-hidden="true" />
            </span>
          </div>
          <div className="tabular-nums text-3xl font-bold tracking-tight text-zinc-950">
            {summary.total}
          </div>
          <p className="m-0 text-xs font-medium text-zinc-600">
            Tất cả hóa đơn Online &amp; tại quầy
          </p>
        </article>

        <article className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card flex flex-col gap-2">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Đã thanh toán</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700">
              <CheckCircle2 size={17} aria-hidden="true" />
            </span>
          </div>
          <div className="tabular-nums text-3xl font-bold tracking-tight text-zinc-950">
            {summary.paid}
          </div>
          <p className="m-0 text-xs font-medium text-zinc-600">
            Giao dịch hoàn tất &amp; đã kích hoạt
          </p>
        </article>

        <article className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card flex flex-col gap-2">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Chờ thanh toán</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 border border-amber-200 text-amber-700">
              <Clock size={17} aria-hidden="true" />
            </span>
          </div>
          <div className="tabular-nums text-3xl font-bold tracking-tight text-zinc-950">
            {summary.pending}
          </div>
          <p className="m-0 text-xs font-medium text-zinc-600">
            Đơn hàng đang chờ xác nhận thanh toán
          </p>
        </article>
      </section>

      {/* Filter Toolbar */}
      <section
        aria-label="Bộ lọc hóa đơn"
        className="rounded-2xl border border-zinc-300 bg-white p-4 cal-shadow-card"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-3 relative flex items-center">
            <span
              aria-hidden="true"
              className="absolute left-3 text-zinc-500 pointer-events-none"
            >
              <Search size={15} />
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm mã hóa đơn..."
              aria-label="Tìm mã hóa đơn hoặc sản phẩm"
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-zinc-300 bg-white text-sm text-zinc-950 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-950"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Trạng thái thanh toán"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full h-10 px-3 rounded-xl border border-zinc-300 bg-white text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="Đã thanh toán">Đã thanh toán</option>
              <option value="Chưa thanh toán">Chờ thanh toán</option>
              <option value="Đã hủy">Đã hủy</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Khoảng thời gian"
              value={monthFilter}
              onChange={(e) => {
                setMonthFilter(e.target.value);
                setPage(1);
              }}
              className="w-full h-10 px-3 rounded-xl border border-zinc-300 bg-white text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
            >
              <option value="all">Tất cả thời gian</option>
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Chi nhánh"
              value={branchFilter}
              onChange={(e) => {
                setBranchFilter(e.target.value);
                setPage(1);
              }}
              className="w-full h-10 px-3 rounded-xl border border-zinc-300 bg-white text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
            >
              <option value="all">Tất cả chi nhánh</option>
              {branchOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Kênh mua hàng"
              value={channelFilter}
              onChange={(e) => {
                setChannelFilter(e.target.value);
                setPage(1);
              }}
              className="w-full h-10 px-3 rounded-xl border border-zinc-300 bg-white text-sm text-zinc-950 focus:outline-none focus:border-zinc-950"
            >
              <option value="all">Tất cả kênh</option>
              <option value="Online">Online</option>
              <option value="POS">Tại quầy (POS)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Loading / Error / Empty */}
      {loading && (
        <div className="rounded-2xl border border-zinc-300 bg-white p-6 cal-shadow-card">
          <LoadingState message="Đang tải danh sách hóa đơn..." />
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-zinc-300 bg-white p-6 cal-shadow-card">
          <ErrorState
            message={error}
            onRetry={handleRetry}
          />
        </div>
      )}

      {!loading && !error && filteredInvoices.length === 0 && (
        <div className="rounded-2xl border border-zinc-300 bg-white p-8 cal-shadow-card">
          <EmptyState
            title={
              hasActiveFilters
                ? 'Không tìm thấy hóa đơn phù hợp'
                : 'Chưa có hóa đơn nào'
            }
            description={
              hasActiveFilters
                ? 'Thử thay đổi từ khóa tìm kiếm hoặc xóa bộ lọc hiện tại.'
                : 'Bạn chưa có giao dịch nào tại FitnessLife.'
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

      {/* Desktop Table */}
      {!loading && !error && filteredInvoices.length > 0 && (
        <>
          <section
            aria-label="Danh sách hóa đơn"
            className="hidden md:block rounded-2xl border border-zinc-300 bg-white overflow-hidden cal-shadow-card"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50">
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-600 whitespace-nowrap">
                      Mã hóa đơn
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-600 whitespace-nowrap">
                      Ngày mua
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-600 whitespace-nowrap">
                      Chi nhánh
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-600">
                      Sản phẩm &amp; gói tập
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-600 whitespace-nowrap">
                      Kênh
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-600 whitespace-nowrap">
                      Phương thức
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-600 text-right whitespace-nowrap">
                      Tổng thanh toán
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-600 whitespace-nowrap">
                      Trạng thái
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-600 text-right whitespace-nowrap">
                      Hành động
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {pagedInvoices.map((inv) => {
                    const badge = getStatusBadgeProps(inv.trangThai);
                    const summaryText =
                      inv.itemsSummary.length > 0
                        ? inv.itemsSummary.join(', ')
                        : 'Đơn hàng FitnessLife';
                    return (
                      <tr key={inv.maHoaDon} className="hover:bg-zinc-50/70 transition-colors">
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-zinc-950 tabular-nums whitespace-nowrap">
                          {inv.maHoaDon}
                        </td>
                        <td className="px-4 py-3.5 text-sm text-zinc-700 tabular-nums whitespace-nowrap">
                          {formatDateTimeVn(inv.ngayLap)}
                        </td>
                        <td className="px-4 py-3.5 text-sm text-zinc-950 whitespace-nowrap">
                          {inv.tenChiNhanh}
                        </td>
                        <td className="px-4 py-3.5 text-sm text-zinc-950 max-w-[260px] truncate">
                          {summaryText}
                        </td>
                        <td className="px-4 py-3.5 text-sm text-zinc-600 whitespace-nowrap">
                          {getChannelLabel(inv.kenhLap)}
                        </td>
                        <td className="px-4 py-3.5 text-sm text-zinc-600 whitespace-nowrap">
                          {inv.hinhThucThanhToan}
                        </td>
                        <td className="px-4 py-3.5 text-right text-sm font-semibold text-zinc-950 tabular-nums whitespace-nowrap">
                          {formatVnd(inv.thanhTien)}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <Badge tone={badge.tone}>{badge.label}</Badge>
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            {inv.trangThai === 'Chưa thanh toán' && (
                              <Link to={`/member/payment/${encodeURIComponent(inv.maHoaDon)}`}>
                                <Button
                                  variant="primary"
                                  size="sm"
                                  className="rounded-xl cal-shadow-btn-primary"
                                >
                                  Thanh toán
                                </Button>
                              </Link>
                            )}
                            <Link to={`/member/invoices/${encodeURIComponent(inv.maHoaDon)}`}>
                              <Button
                                variant="outline"
                                size="sm"
                                className="rounded-xl cal-shadow-btn-outline"
                              >
                                Xem chi tiết
                              </Button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3.5 border-t border-zinc-200 bg-white">
              <Pagination
                page={safePage - 1}
                pageCount={totalPages}
                onPageChange={(nextZeroBased) => setPage(nextZeroBased + 1)}
                labels={{
                  navigation: 'Phân trang hóa đơn',
                  previous: 'Trước',
                  next: 'Sau',
                  pageOf: (p, total) => `Trang ${p} / ${total}`,
                }}
              />
            </div>
          </section>

          {/* Mobile Cards */}
          <div className="md:hidden flex flex-col gap-3">
            {pagedInvoices.map((inv) => {
              const badge = getStatusBadgeProps(inv.trangThai);
              const summaryText =
                inv.itemsSummary.length > 0
                  ? inv.itemsSummary.join(', ')
                  : 'Đơn hàng FitnessLife';
              return (
                <article
                  key={inv.maHoaDon}
                  className="rounded-2xl border border-zinc-300 bg-white p-4 cal-shadow-card flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-zinc-950 tabular-nums truncate">
                        {inv.maHoaDon}
                      </p>
                      <p className="text-xs text-zinc-600 tabular-nums mt-0.5">
                        {formatDateTimeVn(inv.ngayLap)} · {inv.tenChiNhanh}
                      </p>
                    </div>
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                  </div>

                  <div className="flex flex-col gap-1 pt-2.5 border-t border-zinc-200">
                    <p className="text-sm font-semibold text-zinc-950">{summaryText}</p>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-600">
                        {getChannelLabel(inv.kenhLap)} · {inv.hinhThucThanhToan}
                      </span>
                      <span className="text-sm font-bold text-zinc-950 tabular-nums">
                        {formatVnd(inv.thanhTien)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    {inv.trangThai === 'Chưa thanh toán' && (
                      <Link to={`/member/payment/${encodeURIComponent(inv.maHoaDon)}`}>
                        <Button
                          variant="primary"
                          className="w-full rounded-xl cal-shadow-btn-primary"
                        >
                          Tiếp tục thanh toán
                        </Button>
                      </Link>
                    )}
                    <Link to={`/member/invoices/${encodeURIComponent(inv.maHoaDon)}`}>
                      <Button
                        variant="outline"
                        className="w-full rounded-xl cal-shadow-btn-outline"
                      >
                        Xem chi tiết
                      </Button>
                    </Link>
                  </div>
                </article>
              );
            })}

            <div className="rounded-2xl border border-zinc-300 bg-white p-3 cal-shadow-card">
              <Pagination
                page={safePage - 1}
                pageCount={totalPages}
                onPageChange={(nextZeroBased) => setPage(nextZeroBased + 1)}
                labels={{
                  navigation: 'Phân trang hóa đơn',
                  previous: 'Trước',
                  next: 'Sau',
                  pageOf: (p, total) => `Trang ${p} / ${total}`,
                }}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
