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
import { TrainerRatingsProvider } from './TrainerRatingsContext';
import {
  useTrainerRatings,
  type ReviewSortOption,
} from './trainerRatingsContextInstance';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return (parts[0] ?? '').slice(0, 2).toUpperCase();
  return `${parts[parts.length - 2]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
}

function formatVnDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
            Đánh giá & thống kê
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: 'var(--fl-text-muted)' }}>
            Theo dõi hiệu suất huấn luyện và phản hồi từ hội viên.
          </p>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <Button variant="outline" size="sm" onClick={goToPrevMonth} aria-label="Tháng trước">
            <ChevronLeft size={15} />
          </Button>
          <span
            className="tabular-nums"
            style={{
              padding: '6px 14px',
              borderRadius: 'var(--fl-radius-md)',
              border: '1px solid var(--fl-border)',
              backgroundColor: 'var(--fl-bg-surface)',
              fontSize: '0.875rem',
              fontWeight: 600,
            }}
          >
            {monthLabel}
          </span>
          <Button variant="outline" size="sm" onClick={goToNextMonth} aria-label="Tháng sau">
            <ChevronRight size={15} />
          </Button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={refresh} />}

      {/* 4 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px' }}>
        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Buổi tập đã hoàn thành</span>
            <CheckCircle2 size={16} color="var(--fl-text-muted)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '10px' }}>
            <span className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
              {loading && !kpis ? '—' : (kpis?.completedSessions ?? 0)}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Trong tháng</span>
          </div>
        </Card>

        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Tổng giờ huấn luyện</span>
            <Clock size={16} color="var(--fl-text-muted)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '10px' }}>
            <span className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
              {loading && !kpis
                ? '—'
                : `${String(kpis?.totalTrainingHours ?? 0).replace('.', ',')} giờ`}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Đã hoàn thành</span>
          </div>
        </Card>

        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Điểm đánh giá trung bình</span>
            <Star size={16} fill="#18181b" color="#18181b" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '10px' }}>
            <span className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
              {loading && !kpis
                ? '—'
                : kpis?.avgRating !== null && kpis?.avgRating !== undefined
                  ? `${kpis.avgRating.toFixed(1).replace('.', ',')}/5`
                  : '—'}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Thang điểm 5</span>
          </div>
        </Card>

        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Số lượt đánh giá</span>
            <MessageSquare size={16} color="var(--fl-text-muted)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '10px' }}>
            <span className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
              {loading && !kpis ? '—' : totalReviews}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Từ hội viên</span>
          </div>
        </Card>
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

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <select
              value={starsFilter === 'all' ? 'all' : String(starsFilter)}
              onChange={(e) =>
                setStarsFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              aria-label="Lọc theo số sao"
              style={{
                padding: '6px 10px',
                borderRadius: 'var(--fl-radius-md)',
                border: '1px solid var(--fl-border)',
                backgroundColor: 'var(--fl-bg-surface)',
                fontSize: '0.8125rem',
              }}
            >
              <option value="all">Tất cả mức sao</option>
              <option value="5">5 sao</option>
              <option value="4">4 sao</option>
              <option value="3">3 sao</option>
              <option value="2">2 sao</option>
              <option value="1">1 sao</option>
            </select>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as ReviewSortOption)}
              aria-label="Sắp xếp đánh giá"
              style={{
                padding: '6px 10px',
                borderRadius: 'var(--fl-radius-md)',
                border: '1px solid var(--fl-border)',
                backgroundColor: 'var(--fl-bg-surface)',
                fontSize: '0.8125rem',
              }}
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
                  <div>Buổi tập: {formatVnDate(rev.sessionDate)}</div>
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
