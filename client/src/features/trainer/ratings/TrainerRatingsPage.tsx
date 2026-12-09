import '../../../styles/cal-portal.css';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageSquare,
  Star,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Chart,
  EmptyState,
  ErrorState,
  LoadingState,
  type ChartDatum,
} from '../../../components/ui';
import { formatIsoDateVn, getInitials } from '../../../utils/formatters';
import { TrainerRatingsProvider } from './TrainerRatingsContext';
import {
  useTrainerRatings,
  type ReviewSortOption,
} from './trainerRatingsContextInstance';

function renderStars(count: number, size = 14) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          fill={i <= count ? '#18181b' : 'transparent'}
          color={i <= count ? '#18181b' : '#cbd5e1'}
        />
      ))}
    </span>
  );
}

function TrainerRatingsContent() {
  const {
    data,
    loading,
    error,
    month,
    year,
    goToPrevMonth,
    goToNextMonth,
    starsFilter,
    setStarsFilter,
    sort,
    setSort,
    page,
    pageSize,
    setPage,
    refresh,
  } = useTrainerRatings();

  const monthLabel = `Tháng ${String(month).padStart(2, '0')}/${year}`;
  const kpis = data?.kpis;
  const chartData: ChartDatum[] = (data?.weeklySessions ?? []).map((w) => ({
    label: w.weekLabel,
    value: w.sessions,
    tooltip: `${w.weekLabel}: ${w.sessions} buổi`,
  }));

  const breakdown = data?.ratingBreakdown ?? [
    { stars: 5, count: 0 },
    { stars: 4, count: 0 },
    { stars: 3, count: 0 },
    { stars: 2, count: 0 },
    { stars: 1, count: 0 },
  ];
  const totalReviews = kpis?.totalReviews ?? 0;

  const reviews = data?.reviews.items ?? [];
  const reviewsTotal = data?.reviews.total ?? 0;
  const totalPages = data?.reviews.totalPages ?? 1;
  const startRec = reviewsTotal === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRec = Math.min(reviewsTotal, page * pageSize);

  return (
    <div className="cal-portal flex flex-col gap-6 text-zinc-950">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="m-0 text-3xl font-bold tracking-tight text-zinc-950">Đánh giá & thống kê</h1>
          <p className="mt-1.5 mb-0 text-base text-zinc-600">
            Theo dõi hiệu suất huấn luyện và phản hồi từ hội viên.
          </p>
        </div>

        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-300 bg-white text-zinc-950 hover:bg-zinc-100 hover:border-zinc-950 cal-shadow-btn-outline"
            onClick={goToPrevMonth}
            aria-label="Tháng trước"
          >
            <ChevronLeft size={17} />
          </button>
          <span className="inline-flex h-10 items-center px-4 rounded-xl border border-zinc-300 bg-white text-[15px] font-bold text-zinc-950 tabular-nums cal-shadow-btn-outline">
            {monthLabel}
          </span>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-300 bg-white text-zinc-950 hover:bg-zinc-100 hover:border-zinc-950 cal-shadow-btn-outline"
            onClick={goToNextMonth}
            aria-label="Tháng sau"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={refresh} />}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Buổi tập đã hoàn thành</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
              <CheckCircle2 size={17} />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-4xl font-bold tracking-tight text-zinc-950 tabular-nums">
              {loading && !kpis ? '—' : (kpis?.completedSessions ?? 0)}
            </span>
            <span className="text-sm font-medium text-zinc-600">Trong tháng</span>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Tổng giờ huấn luyện</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
              <Clock size={17} />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-4xl font-bold tracking-tight text-zinc-950 tabular-nums">
              {loading && !kpis
                ? '—'
                : `${String(kpis?.totalTrainingHours ?? 0).replace('.', ',')} giờ`}
            </span>
            <span className="text-sm font-medium text-zinc-600">Đã hoàn thành</span>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Điểm đánh giá trung bình</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
              <Star size={17} fill="#0a0a0a" color="#0a0a0a" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-4xl font-bold tracking-tight text-zinc-950 tabular-nums">
              {loading && !kpis
                ? '—'
                : kpis?.avgRating !== null && kpis?.avgRating !== undefined
                  ? `${kpis.avgRating.toFixed(1).replace('.', ',')}/5`
                  : '—'}
            </span>
            <span className="text-sm font-medium text-zinc-600">Thang điểm 5</span>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Số lượt đánh giá</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
              <MessageSquare size={17} />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-4xl font-bold tracking-tight text-zinc-950 tabular-nums">
              {loading && !kpis ? '—' : totalReviews}
            </span>
            <span className="text-sm font-medium text-zinc-600">Từ hội viên</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
        <Card
          title="Số buổi huấn luyện theo tuần"
          subtitle="Chỉ tính các buổi tập đã xác nhận hoàn thành"
          actions={
            <span
              className="tabular-nums"
              style={{
                padding: '4px 10px',
                borderRadius: 'var(--fl-radius-full)',
                border: '1px solid var(--fl-border)',
                fontSize: '0.75rem',
                color: 'var(--fl-text-secondary)',
              }}
            >
              {monthLabel}
            </span>
          }
        >
          {loading && !data ? (
            <LoadingState message="Đang tải biểu đồ..." />
          ) : (
            <Chart
              data={chartData}
              barColor="#18181b"
              height={210}
              emptyMessage="Chưa có buổi tập hoàn thành trong tháng."
            />
          )}
        </Card>

        <Card
          title="Tổng quan đánh giá"
          actions={
            <span style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
              {totalReviews} lượt đánh giá
            </span>
          }
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '18px' }}>
            <div className="tabular-nums" style={{ fontSize: '2.25rem', fontWeight: 700, letterSpacing: '-0.03em' }}>
              {kpis?.avgRating !== null && kpis?.avgRating !== undefined
                ? `${kpis.avgRating.toFixed(1).replace('.', ',')}/5`
                : '0/5'}
            </div>
            <div>
              {renderStars(Math.round(kpis?.avgRating ?? 0), 16)}
              <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginTop: '4px' }}>
                Dựa trên các buổi tập đã hoàn thành
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {breakdown.map((row) => {
              const pct = totalReviews > 0 ? Math.round((row.count / totalReviews) * 100) : 0;
              return (
                <div key={row.stars} style={{ display: 'grid', gridTemplateColumns: '48px 1fr 28px', alignItems: 'center', gap: '10px', fontSize: '0.8125rem' }}>
                  <span style={{ color: 'var(--fl-text-secondary)' }}>{row.stars} sao</span>
                  <div style={{ height: '7px', borderRadius: 'var(--fl-radius-full)', backgroundColor: 'var(--fl-bg-subtle)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        backgroundColor: '#18181b',
                        borderRadius: 'var(--fl-radius-full)',
                      }}
                    />
                  </div>
                  <span className="tabular-nums" style={{ textAlign: 'right', color: 'var(--fl-text-muted)' }}>
                    {row.count}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Member Reviews List */}
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Đánh giá từ hội viên</h2>
            <Badge tone="neutral">{reviewsTotal}</Badge>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              className="h-10 rounded-xl border border-zinc-300 bg-white px-3.5 text-[15px] font-medium text-zinc-950 focus:border-zinc-950 focus:outline-none"
              value={starsFilter === 'all' ? 'all' : String(starsFilter)}
              onChange={(e) =>
                setStarsFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              aria-label="Lọc theo số sao"
            >
              <option value="all">Tất cả mức sao</option>
              <option value="5">5 sao</option>
              <option value="4">4 sao</option>
              <option value="3">3 sao</option>
              <option value="2">2 sao</option>
              <option value="1">1 sao</option>
            </select>

            <select
              className="h-10 rounded-xl border border-zinc-300 bg-white px-3.5 text-[15px] font-medium text-zinc-950 focus:border-zinc-950 focus:outline-none"
              value={sort}
              onChange={(e) => setSort(e.target.value as ReviewSortOption)}
              aria-label="Sắp xếp đánh giá"
            >
              <option value="newest">Mới nhất</option>
              <option value="oldest">Cũ nhất</option>
              <option value="highest">Điểm cao nhất</option>
              <option value="lowest">Điểm thấp nhất</option>
            </select>
          </div>
        </div>

        {loading && reviews.length === 0 ? (
          <LoadingState message="Đang tải đánh giá..." />
        ) : reviews.length === 0 ? (
          <EmptyState
            title="Chưa có đánh giá nào"
            description="Không có nhận xét nào từ hội viên khớp với bộ lọc hiện tại."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {reviews.map((rev, idx) => (
              <div
                key={rev.appointmentId}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '16px',
                  padding: '14px 0',
                  borderTop: idx === 0 ? '1px solid var(--fl-border)' : undefined,
                  borderBottom: '1px solid var(--fl-border)',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', flex: 1 }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: 'var(--fl-radius-full)',
                      backgroundColor: 'var(--fl-bg-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: 'var(--fl-text-secondary)',
                      flexShrink: 0,
                    }}
                  >
                    {getInitials(rev.memberName)}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{rev.memberName}</span>
                      {renderStars(rev.rating, 13)}
                      <span className="tabular-nums" style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
                        {rev.rating}/5 sao
                      </span>
                    </div>
                    <p style={{ margin: '6px 0 0', fontSize: '0.875rem', color: 'var(--fl-text-secondary)' }}>
                      {rev.comment ? `"${rev.comment}"` : 'Hội viên không để lại nhận xét chi tiết.'}
                    </p>
                  </div>
                </div>

                <div className="tabular-nums" style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)', textAlign: 'right' }}>
                  <div>Buổi tập: {formatIsoDateVn(rev.sessionDate)}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: '14px',
            fontSize: '0.8125rem',
            color: 'var(--fl-text-muted)',
          }}
        >
          <span className="tabular-nums">
            Hiển thị {startRec}–{endRec} / {reviewsTotal} đánh giá
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Button variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>
              Trước
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages || loading} onClick={() => setPage(page + 1)}>
              Sau
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function TrainerRatingsPage() {
  return (
    <TrainerRatingsProvider>
      <TrainerRatingsContent />
    </TrainerRatingsProvider>
  );
}
