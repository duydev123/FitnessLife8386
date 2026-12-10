import '../../styles/cal-portal.css';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CalendarCheck, Clock, LogIn, RotateCcw, Star } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  ErrorState,
  FormField,
  LoadingState,
  Modal,
  Pagination,
  TextInput,
  type TableColumn,
} from '../../components/ui';
import {
  memberPortalApi,
  type MemberHistoryCheckinDto,
  type MemberHistoryInvoiceDto,
  type MemberHistoryPtDto,
} from '../../services/memberPortalApi';
import { ApiClientError } from '../../types/api.types';

type HistoryTab = 'checkins' | 'pt' | 'reviews' | 'invoices';

function formatVnDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('vi-VN');
}

function formatTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[parts.length - 2][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MemberHistoryReviewsPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<HistoryTab>('checkins');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'done' | 'active'>('all');

  const [checkins, setCheckins] = useState<MemberHistoryCheckinDto[]>([]);
  const [ptList, setPtList] = useState<MemberHistoryPtDto[]>([]);
  const [invoices, setInvoices] = useState<MemberHistoryInvoiceDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reviewTarget, setReviewTarget] = useState<MemberHistoryPtDto | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        if (tab === 'checkins') {
          const res = await memberPortalApi.getCheckinHistory({
            from: from || undefined,
            to: to || undefined,
            page,
            limit: 10,
          });
          if (active) {
            setCheckins(res.data);
            setTotal(res.meta?.total ?? res.data.length);
            setError(null);
          }
        } else if (tab === 'pt' || tab === 'reviews') {
          const res = await memberPortalApi.getPtHistory(tab === 'reviews' ? 1 : page, tab === 'reviews' ? 50 : 10);
          if (active) {
            setPtList(res.data);
            setTotal(res.meta?.total ?? res.data.length);
            setError(null);
          }
        } else {
          const res = await memberPortalApi.getInvoiceHistory(page, 10);
          if (active) {
            setInvoices(res.data);
            setTotal(res.meta?.total ?? res.data.length);
            setError(null);
          }
        }
      } catch (err) {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Không thể tải lịch sử');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [tab, page, from, to]);

  async function handleSubmitReview(e: FormEvent) {
    e.preventDefault();
    if (!reviewTarget) return;
    setSubmittingReview(true);
    setReviewError(null);
    try {
      await memberPortalApi.submitReview({
        maLichHen: reviewTarget.maLichHen,
        diemDanhGia: rating,
        nhanXet: comment.trim() || undefined,
      });
      setReviewTarget(null);
      setComment('');
      const res = await memberPortalApi.getPtHistory(tab === 'reviews' ? 1 : page, tab === 'reviews' ? 50 : 10);
      setPtList(res.data);
    } catch (err) {
      setReviewError(err instanceof ApiClientError ? err.message : 'Không thể gửi đánh giá');
    } finally {
      setSubmittingReview(false);
    }
  }

  const branchOptions = useMemo(() => {
    const names = new Set<string>();
    for (const c of checkins) names.add(c.tenChiNhanh);
    return Array.from(names);
  }, [checkins]);

  const filteredCheckins = useMemo(() => {
    return checkins.filter((c) => {
      if (branchFilter !== 'all' && c.tenChiNhanh !== branchFilter) return false;
      if (statusFilter === 'done' && !c.thoiGianRa) return false;
      if (statusFilter === 'active' && c.thoiGianRa) return false;
      return true;
    });
  }, [checkins, branchFilter, statusFilter]);

  const totalMinutes = useMemo(
    () => filteredCheckins.reduce((sum, c) => sum + (c.durationMinutes ?? 0), 0),
    [filteredCheckins],
  );
  const latestCheckin = filteredCheckins[0] ?? checkins[0] ?? null;

  const unreviewedSessions = useMemo(() => ptList.filter((p) => p.canReview), [ptList]);
  const reviewedSessions = useMemo(
    () => ptList.filter((p) => p.diemDanhGia !== null),
    [ptList],
  );

  const checkinColumns: TableColumn<MemberHistoryCheckinDto>[] = [
    {
      key: 'date',
      header: 'Ngày tập',
      render: (r) => <span className="tabular-nums">{formatVnDate(r.thoiGianVao)}</span>,
    },
    { key: 'branch', header: 'Chi nhánh', render: (r) => r.tenChiNhanh },
    {
      key: 'in',
      header: 'Giờ vào',
      render: (r) => <span className="tabular-nums font-mono text-[13px]">{formatTime(r.thoiGianVao)}</span>,
    },
    {
      key: 'out',
      header: 'Giờ ra',
      render: (r) => (
        <span className="tabular-nums font-mono text-[13px]">
          {r.thoiGianRa ? formatTime(r.thoiGianRa) : '—'}
        </span>
      ),
    },
    {
      key: 'dur',
      header: 'Thời gian tập',
      render: (r) => (r.durationMinutes !== null ? `${r.durationMinutes} phút` : 'Đang tập'),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (r) =>
        r.thoiGianRa ? <Badge tone="success">Hoàn tất</Badge> : <Badge tone="warning">Đang tập</Badge>,
    },
  ];

  const ptColumns: TableColumn<MemberHistoryPtDto>[] = [
    {
      key: 'date',
      header: 'Ngày tập',
      render: (r) => <span className="tabular-nums">{formatVnDate(r.ngayTap)}</span>,
    },
    { key: 'trainer', header: 'Huấn luyện viên', render: (r) => <strong>{r.tenHlv}</strong> },
    { key: 'branch', header: 'Chi nhánh', render: (r) => r.tenChiNhanh },
    {
      key: 'time',
      header: 'Thời gian',
      render: (r) => (
        <span className="tabular-nums font-mono text-[13px]">
          {r.batDau} – {r.ketThuc}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái lịch hẹn',
      render: (r) => (
        <Badge
          tone={
            r.trangThai === 'Đã hoàn thành'
              ? 'success'
              : r.trangThai === 'Hủy'
                ? 'danger'
                : 'neutral'
          }
        >
          {r.trangThai}
        </Badge>
      ),
    },
    {
      key: 'rating',
      header: 'Đánh giá',
      render: (r) =>
        r.diemDanhGia ? (
          <span className="text-[13px] text-[#242424]">
            {'★'.repeat(r.diemDanhGia)} {r.nhanXet ? `— ${r.nhanXet}` : ''}
          </span>
        ) : (
          <span className="text-[13px] text-[#676B75]">Chưa đánh giá</span>
        ),
    },
    {
      key: 'action',
      header: 'Thao tác',
      align: 'right',
      render: (r) =>
        r.canReview ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setReviewTarget(r);
              setRating(5);
              setComment('');
              setReviewError(null);
            }}
          >
            <Star size={13} aria-hidden="true" />
            Viết đánh giá
          </Button>
        ) : null,
    },
  ];

  const invoiceColumns: TableColumn<MemberHistoryInvoiceDto>[] = [
    { key: 'id', header: 'Mã hóa đơn', render: (r) => <span className="mono">{r.maHoaDon}</span> },
    {
      key: 'date',
      header: 'Ngày lập',
      render: (r) => <span className="tabular-nums">{formatVnDate(r.ngayLap)}</span>,
    },
    { key: 'branch', header: 'Chi nhánh', render: (r) => r.tenChiNhanh },
    { key: 'items', header: 'Chi tiết', render: (r) => r.itemsSummary.join(', ') || '—' },
    {
      key: 'total',
      header: 'Thành tiền',
      align: 'right',
      render: (r) => (
        <strong className="tabular-nums">{Math.round(r.thanhTien).toLocaleString('vi-VN')} ₫</strong>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (r) => (
        <Badge
          tone={
            r.trangThai === 'Đã thanh toán'
              ? 'success'
              : r.trangThai === 'Đã hủy'
                ? 'danger'
                : 'warning'
          }
        >
          {r.trangThai}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-2">
          {r.trangThai === 'Chưa thanh toán' && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => navigate(`/member/payment/${encodeURIComponent(r.maHoaDon)}`)}
            >
              Thanh toán
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate(`/member/invoices/${encodeURIComponent(r.maHoaDon)}`)}
          >
            Chi tiết
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="cal-portal flex flex-col gap-6 text-zinc-950">
      {/* Header & Stitch Tabs */}
      <header className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-3xl font-bold tracking-tight text-zinc-950">
            Lịch sử &amp; đánh giá
          </h1>
          <p className="mt-1 mb-0 text-base text-zinc-600">
            Theo dõi lịch sử tập luyện và chia sẻ trải nghiệm với huấn luyện viên.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Phân loại lịch sử tập luyện"
          className="flex items-center gap-6 border-b border-[#E5E7EB] overflow-x-auto"
        >
          {(
            [
              ['checkins', 'Lịch sử check-in'],
              ['pt', 'Lịch sử tập PT'],
              ['reviews', 'Đánh giá'],
              ['invoices', 'Lịch sử hóa đơn'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => {
                setTab(key);
                setPage(1);
              }}
              className={`pb-2.5 border-b-2 text-[14px] leading-5 font-medium whitespace-nowrap transition-colors ${
                tab === key
                  ? 'border-[#242424] text-[#242424]'
                  : 'border-transparent text-[#676B75] hover:text-[#242424]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* TAB 1: Lịch sử check-in */}
      {tab === 'checkins' && (
        <div className="flex flex-col gap-5">
          {/* 3 Summary KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card flex flex-col gap-2">
              <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
                <span>Số lượt check-in</span>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
                  <LogIn size={17} aria-hidden="true" />
                </span>
              </div>
              <div className="tabular-nums text-3xl font-bold tracking-tight text-zinc-950">
                {total} lượt
              </div>
              <p className="m-0 text-xs font-medium text-zinc-600">Tổng số lượt đã ghi nhận</p>
            </div>

            <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card flex flex-col gap-2">
              <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
                <span>Tổng thời gian tập (trang hiện tại)</span>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
                  <Clock size={17} aria-hidden="true" />
                </span>
              </div>
              <div className="tabular-nums text-3xl font-bold tracking-tight text-zinc-950">
                {Math.floor(totalMinutes / 60)} giờ {totalMinutes % 60} phút
              </div>
              <p className="m-0 text-xs font-medium text-zinc-600">Tính từ các phiên đã hoàn tất</p>
            </div>

            <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card flex flex-col gap-2">
              <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
                <span>Lần check-in gần nhất</span>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
                  <CalendarCheck size={17} aria-hidden="true" />
                </span>
              </div>
              <div className="tabular-nums text-2xl font-bold tracking-tight text-zinc-950">
                {latestCheckin
                  ? `${formatVnDate(latestCheckin.thoiGianVao)} · ${formatTime(latestCheckin.thoiGianVao)}`
                  : 'Chưa có'}
              </div>
              <p className="m-0 text-xs font-medium text-zinc-600 truncate">
                {latestCheckin ? latestCheckin.tenChiNhanh : '—'}
              </p>
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 w-full sm:w-auto">
              <input
                id="hist-from"
                aria-label="Từ ngày"
                type="date"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setPage(1);
                }}
                className="w-full sm:w-auto h-10 px-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[13px] text-[#242424] focus:outline-none focus:border-[#242424]"
              />
              <input
                id="hist-to"
                aria-label="Đến ngày"
                type="date"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setPage(1);
                }}
                className="w-full sm:w-auto h-10 px-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[13px] text-[#242424] focus:outline-none focus:border-[#242424]"
              />
              <select
                aria-label="Chi nhánh"
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="w-full sm:w-auto h-10 px-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[13px] text-[#242424] focus:outline-none focus:border-[#242424]"
              >
                <option value="all">Tất cả chi nhánh</option>
                {branchOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Trạng thái"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'done' | 'active')}
                className="w-full sm:w-auto h-10 px-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[13px] text-[#242424] focus:outline-none focus:border-[#242424]"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="done">Hoàn tất</option>
                <option value="active">Đang tập</option>
              </select>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setFrom('');
                setTo('');
                setBranchFilter('all');
                setStatusFilter('all');
                setPage(1);
              }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              Xóa bộ lọc
            </Button>
          </div>

          {loading ? (
            <LoadingState message="Đang tải dữ liệu..." />
          ) : error ? (
            <ErrorState message={error} />
          ) : (
            <div className="flex flex-col gap-3">
              <DataTable
                columns={checkinColumns}
                rows={filteredCheckins}
                rowKey={(r) => r.maCheckIn}
                emptyMessage="Không có dữ liệu check-in phù hợp."
              />
              <Pagination
                page={page - 1}
                pageCount={Math.max(1, Math.ceil(total / 10))}
                onPageChange={(nextZeroBased) => setPage(nextZeroBased + 1)}
                labels={{
                  navigation: 'Phân trang lịch sử',
                  previous: 'Trước',
                  next: 'Sau',
                  pageOf: (p, count) => `Trang ${p + 1} / ${count}`,
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Lịch sử tập PT */}
      {tab === 'pt' && (
        <section className="rounded-2xl border border-zinc-300 bg-white p-5 cal-shadow-card flex flex-col gap-4">
          <div>
            <h2 className="m-0 text-[16px] font-semibold text-[#242424]">Lịch sử buổi tập PT</h2>
            <p className="m-0 mt-0.5 text-[13px] text-[#676B75]">
              Bạn có thể gửi đánh giá cho các buổi tập đã hoàn thành.
            </p>
          </div>
          {loading ? (
            <LoadingState message="Đang tải dữ liệu..." />
          ) : error ? (
            <ErrorState message={error} />
          ) : (
            <>
              <DataTable columns={ptColumns} rows={ptList} rowKey={(r) => r.maLichHen} />
              <Pagination
                page={page - 1}
                pageCount={Math.max(1, Math.ceil(total / 10))}
                onPageChange={(nextZeroBased) => setPage(nextZeroBased + 1)}
                labels={{
                  navigation: 'Phân trang lịch sử PT',
                  previous: 'Trước',
                  next: 'Sau',
                  pageOf: (p, count) => `Trang ${p + 1} / ${count}`,
                }}
              />
            </>
          )}
        </section>
      )}

      {/* TAB 3: Đánh giá */}
      {tab === 'reviews' && (
        <div className="flex flex-col gap-6">
          {loading ? (
            <LoadingState message="Đang tải đánh giá..." />
          ) : error ? (
            <ErrorState message={error} />
          ) : (
            <>
              <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="m-0 text-[16px] font-semibold text-[#242424]">
                    Buổi tập chưa đánh giá
                  </h2>
                  <Badge tone="neutral">{unreviewedSessions.length} buổi</Badge>
                </div>

                {unreviewedSessions.length === 0 ? (
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-5">
                    <EmptyState title="Bạn đã đánh giá tất cả buổi tập hoàn thành" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {unreviewedSessions.map((apt) => (
                      <div
                        key={apt.maLichHen}
                        className="rounded-2xl border border-zinc-300 bg-white p-5 cal-shadow-card flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-[#F3F4F6] text-[#242424] flex items-center justify-center text-[13px] font-semibold shrink-0">
                            {getInitials(apt.tenHlv)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[14px] font-semibold text-[#242424] truncate">
                              {apt.tenHlv}
                            </div>
                            <div className="text-[12px] text-[#676B75] truncate">
                              {formatVnDate(apt.ngayTap)} · {apt.batDau} – {apt.ketThuc} · {apt.tenChiNhanh}
                            </div>
                          </div>
                        </div>

                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => {
                            setReviewTarget(apt);
                            setRating(5);
                            setComment('');
                            setReviewError(null);
                          }}
                        >
                          Viết đánh giá
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="m-0 text-[16px] font-semibold text-[#242424]">Đánh giá của tôi</h2>
                  <Badge tone="neutral">{reviewedSessions.length} đánh giá</Badge>
                </div>

                {reviewedSessions.length === 0 ? (
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-5">
                    <EmptyState title="Chưa có đánh giá nào được gửi" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {reviewedSessions.map((apt) => (
                      <div
                        key={apt.maLichHen}
                        className="rounded-2xl border border-zinc-300 bg-white p-5 cal-shadow-card flex flex-col gap-2.5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-[#F3F4F6] text-[#242424] flex items-center justify-center text-[12px] font-semibold shrink-0">
                              {getInitials(apt.tenHlv)}
                            </div>
                            <div className="min-w-0">
                              <div className="text-[14px] font-semibold text-[#242424] truncate">
                                {apt.tenHlv}
                              </div>
                              <div className="text-[12px] text-[#676B75]">
                                {formatVnDate(apt.ngayTap)} · {apt.tenChiNhanh}
                              </div>
                            </div>
                          </div>
                          <span className="text-[14px] font-semibold text-[#242424] shrink-0">
                            {'★'.repeat(apt.diemDanhGia ?? 0)}
                          </span>
                        </div>
                        <p className="m-0 text-[13px] leading-[18px] text-[#676B75]">
                          {apt.nhanXet || 'Không có nhận xét thêm.'}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}

      {/* TAB 4: Lịch sử hóa đơn */}
      {tab === 'invoices' && (
        <section className="rounded-2xl border border-zinc-300 bg-white p-5 cal-shadow-card flex flex-col gap-4">
          <div>
            <h2 className="m-0 text-[16px] font-semibold text-[#242424]">Lịch sử hóa đơn</h2>
            <p className="m-0 mt-0.5 text-[13px] text-[#676B75]">
              Theo dõi các hóa đơn mua gói dịch vụ và sản phẩm tại chi nhánh hoặc trực tuyến.
            </p>
          </div>
          {loading ? (
            <LoadingState message="Đang tải hóa đơn..." />
          ) : error ? (
            <ErrorState message={error} />
          ) : (
            <>
              <DataTable columns={invoiceColumns} rows={invoices} rowKey={(r) => r.maHoaDon} />
              <Pagination
                page={page - 1}
                pageCount={Math.max(1, Math.ceil(total / 10))}
                onPageChange={(nextZeroBased) => setPage(nextZeroBased + 1)}
                labels={{
                  navigation: 'Phân trang hóa đơn',
                  previous: 'Trước',
                  next: 'Sau',
                  pageOf: (p, count) => `Trang ${p + 1} / ${count}`,
                }}
              />
            </>
          )}
        </section>
      )}

      {/* Review Modal */}
      <Modal
        open={reviewTarget !== null}
        title="Viết đánh giá buổi tập PT"
        onClose={() => setReviewTarget(null)}
      >
        {reviewTarget && (
          <form onSubmit={handleSubmitReview} className="grid gap-3.5">
            <div className="rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] p-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#FFFFFF] text-[#242424] flex items-center justify-center text-[13px] font-semibold shrink-0">
                {getInitials(reviewTarget.tenHlv)}
              </div>
              <div>
                <div className="text-[14px] font-semibold text-[#242424]">{reviewTarget.tenHlv}</div>
                <div className="text-[12px] text-[#676B75]">
                  {formatVnDate(reviewTarget.ngayTap)} · {reviewTarget.batDau} – {reviewTarget.ketThuc}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-[#242424]">Số sao (1–5)</span>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`${star} sao`}
                    onClick={() => setRating(star)}
                    className={`w-9 h-9 rounded-lg border text-[16px] flex items-center justify-center transition-colors ${
                      star <= rating
                        ? 'border-[#242424] bg-[#242424] text-[#FFFFFF]'
                        : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#676B75]'
                    }`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>

            <FormField label="Nhận xét (tối đa 500 ký tự)" htmlFor="review-comment">
              <TextInput
                id="review-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={500}
                placeholder="Chia sẻ trải nghiệm buổi tập..."
              />
            </FormField>

            {reviewError && <ErrorState message={reviewError} />}

            <div className="flex justify-end gap-2.5">
              <Button type="button" variant="outline" onClick={() => setReviewTarget(null)}>
                Hủy
              </Button>
              <Button type="submit" loading={submittingReview}>
                Gửi đánh giá
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
