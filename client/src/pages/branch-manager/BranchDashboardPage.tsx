import { useMemo, useState } from 'react';
import { Activity, Banknote, Calendar, Gauge, LogIn, RefreshCw, Search } from 'lucide-react';
import { Badge, Button, Card, DataTable, EmptyState, ErrorState, LoadingState, Pagination } from '../../components/ui';
import type { TableColumn } from '../../components/ui';
import { DashboardMetricCard } from '../../features/dashboard/DashboardMetricCard';
import { OccupancyLineChart } from '../../features/dashboard/OccupancyLineChart';
import { RevenueBarChart } from '../../features/dashboard/RevenueBarChart';
import { dashboardCopy as copy } from '../../features/dashboard/dashboard.copy';
import type { BranchCheckIn, HourlyOccupancy } from '../../features/dashboard/dashboard.types';
import { useBranchDashboard } from '../../features/dashboard/useBranchDashboard';

type ReportPeriod = 'this_month' | 'last_month' | 'custom';

interface DateRange {
  start: string;
  end: string;
}

const CHECKIN_PAGE_SIZE = 5;

function getLocalDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function toDateInput(value: Date): string {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
}

function monthRange(date: string, offset: number): DateRange {
  const current = new Date(`${date}T12:00:00`);
  const firstDay = new Date(current.getFullYear(), current.getMonth() + offset, 1);
  const lastDay = new Date(current.getFullYear(), current.getMonth() + offset + 1, 0);
  const end = offset === 0 ? date : toDateInput(lastDay);
  return { start: toDateInput(firstDay), end };
}

function shiftDate(value: string, days: number): string {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + days);
  return toDateInput(date);
}

function dayLabel(value: string): string {
  const [, month, day] = value.slice(0, 10).split('-');
  return month && day ? copy.dayLabel(day, month) : value;
}

function fullDateLabel(value: string): string {
  const [year, month, day] = value.slice(0, 10).split('-');
  return year && month && day ? `${day}/${month}/${year}` : value;
}

function reportPeriodLabel(range: DateRange): string {
  const [startYear, startMonth, startDay] = range.start.split('-');
  const [endYear, endMonth, endDay] = range.end.split('-');
  if (!startYear || !startMonth || !startDay || !endYear || !endMonth || !endDay) return '';
  if (startYear === endYear && startMonth === endMonth) {
    return `${startDay}/${startMonth} – ${endDay}/${endMonth}/${endYear}`;
  }
  return `${startDay}/${startMonth}/${startYear} – ${endDay}/${endMonth}/${endYear}`;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatTime(value: string | null): string {
  if (!value) return copy.notCheckedOut;
  return new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(value));
}

function formatWorkoutDuration(start: string, end: string | null): string {
  const startTime = new Date(start).getTime();
  const endTime = end ? new Date(end).getTime() : Date.now();
  if (Number.isNaN(startTime) || Number.isNaN(endTime)) return copy.notCheckedOut;
  const durationMinutes = Math.max(0, Math.floor((endTime - startTime) / 60_000));
  const hours = Math.floor(durationMinutes / 60);
  const minutes = durationMinutes % 60;
  return hours ? `${hours} giờ ${minutes} phút` : `${minutes} phút`;
}

function dateOptionLabel(date: string, today: string): string {
  return date === today ? `${copy.today} (${dayLabel(date)})` : fullDateLabel(date);
}

function checkinColumns(): readonly TableColumn<BranchCheckIn>[] {
  return [
    {
      key: 'member-id',
      header: copy.memberCode,
      render: (row) => <span className="mono text-body-sm text-muted">{row.mahoivien}</span>,
    },
    {
      key: 'member',
      header: copy.memberName,
      render: (row) => <span className="font-medium text-on-background">{row.hoten}</span>,
    },
    {
      key: 'tier',
      header: copy.membershipTier,
      render: (row) => <Badge tone="neutral">{row.tenhang}</Badge>,
    },
    {
      key: 'entry',
      header: copy.entryTime,
      render: (row) => <span className="tabular-nums">{formatTime(row.thoigianvao)}</span>,
    },
    {
      key: 'exit',
      header: copy.exitTime,
      render: (row) => <span className="tabular-nums">{formatTime(row.thoigianra)}</span>,
    },
    {
      key: 'duration',
      header: copy.workoutDuration,
      render: (row) => <span className="tabular-nums">{formatWorkoutDuration(row.thoigianvao, row.thoigianra)}</span>,
    },
    {
      key: 'status',
      header: copy.status,
      render: (row) => (
        <Badge tone={row.thoigianra ? 'neutral' : 'success'}>
          {row.thoigianra ? copy.completedStatus : copy.activeStatus}
        </Badge>
      ),
    },
  ];
}

function peakOccupancy(rows: readonly HourlyOccupancy[]): HourlyOccupancy | undefined {
  return rows.reduce<HourlyOccupancy | undefined>((peak, row) => (
    Number(row.occupancyRate) > Number(peak?.occupancyRate ?? -1) ? row : peak
  ), undefined);
}

export function BranchDashboardPage() {
  const [today] = useState(getLocalDate);
  const [renderTimestamp] = useState(() => new Date());
  const [period, setPeriod] = useState<ReportPeriod>('this_month');
  const initialRange = useMemo(() => monthRange(today, 0), [today]);
  const previousMonthRange = useMemo(() => monthRange(today, -1), [today]);
  const [draftRange, setDraftRange] = useState<DateRange>(initialRange);
  const [customRange, setCustomRange] = useState<DateRange>(initialRange);
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [occupancyDate, setOccupancyDate] = useState(today);
  const [search, setSearch] = useState('');
  const [checkinFilter, setCheckinFilter] = useState('');
  const [checkinPage, setCheckinPage] = useState(0);

  const reportRange = period === 'last_month'
    ? previousMonthRange
    : period === 'custom' ? customRange : initialRange;
  const { data, error, isLoading, retry } = useBranchDashboard(
    today,
    occupancyDate,
    reportRange.start,
    reportRange.end,
  );
  const columns = useMemo(() => checkinColumns(), []);
  const filteredCheckIns = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('vi');
    return (data?.checkInsToday ?? []).filter((row) => {
      const matchesSearch = !query
        || `${row.mahoivien} ${row.hoten}`.toLocaleLowerCase('vi').includes(query);
      const matchesStatus = !checkinFilter
        || (checkinFilter === 'active' ? !row.thoigianra : Boolean(row.thoigianra));
      return matchesSearch && matchesStatus;
    });
  }, [data?.checkInsToday, search, checkinFilter]);
  const pageCount = Math.max(1, Math.ceil(filteredCheckIns.length / CHECKIN_PAGE_SIZE));
  const currentPage = Math.min(checkinPage, pageCount - 1);
  const pageCheckIns = filteredCheckIns.slice(currentPage * CHECKIN_PAGE_SIZE, (currentPage + 1) * CHECKIN_PAGE_SIZE);

  const revenueTotal = (data?.revenueSeries ?? []).reduce((total, point) => total + Number(point.revenue), 0);
  const currentActiveMembers = Number(data?.currentActiveMembers ?? 0);
  const capacity = Number(data?.maxCapacity ?? 0);
  const occupancyRate = capacity > 0 ? (currentActiveMembers / capacity) * 100 : 0;
  const occupancyPeak = peakOccupancy((data?.hourlyOccupancy ?? []).filter((row) => {
    const hour = Number(row.hourSlot.slice(0, 2));
    return hour >= 6 && hour <= 22;
  }));
  const revenueHasData = (data?.revenueSeries ?? []).some((point) => Number(point.revenue) > 0);
  const occupancyDateOptions = [today, shiftDate(today, -1), shiftDate(today, -2)];
  const monthDate = new Date(`${reportRange.end}T12:00:00`);
  const reportMonth = copy.reportMonth(
    String(monthDate.getMonth() + 1).padStart(2, '0'),
    String(monthDate.getFullYear()),
  );
  const rangeLabel = reportPeriodLabel(reportRange);

  const applyCustomRange = () => {
    if (!draftRange.start || !draftRange.end || draftRange.start > draftRange.end || draftRange.end > today) {
      setRangeError(copy.invalidRange);
      return;
    }
    setCustomRange(draftRange);
    setRangeError(null);
    setPeriod('custom');
  };

  return (
    <div className="space-y-3">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="m-0 text-display-lg-mobile font-bold tracking-tight text-on-background sm:text-display-lg">
            {copy.title}
          </h1>
          <p className="mb-0 mt-2 max-w-2xl text-body-md text-muted">{copy.description}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-md border border-border bg-surface p-1" role="group" aria-label={copy.selectPeriod}>
            {([
              ['this_month', copy.thisMonth],
              ['last_month', copy.lastMonth],
              ['custom', copy.customPeriod],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={period === value}
                onClick={() => { setPeriod(value); setRangeError(null); }}
                className={`rounded px-3 py-2 text-label-md ${period === value ? 'border border-border bg-background text-on-background shadow-sm' : 'text-muted hover:text-on-background'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <Button variant="outline" onClick={retry} aria-label={copy.refresh}>
            <RefreshCw size={16} aria-hidden="true" />{copy.refresh}
          </Button>
        </div>
      </header>

      {period === 'custom' && (
        <section className="flex flex-wrap items-end justify-between gap-3 rounded-md border border-border bg-surface p-4" aria-label={copy.customPeriod}>
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-label-md text-on-surface-variant">
              <span>{copy.rangeStart}</span>
              <input
                aria-label={copy.rangeStart}
                className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md"
                max={today}
                type="date"
                value={draftRange.start}
                onChange={(event) => {
                  const start = event.currentTarget.value;
                  setDraftRange((range) => ({ ...range, start }));
                }}
              />
            </label>
            <label className="grid gap-1 text-label-md text-on-surface-variant">
              <span>{copy.rangeEnd}</span>
              <input
                aria-label={copy.rangeEnd}
                className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md"
                max={today}
                type="date"
                value={draftRange.end}
                onChange={(event) => {
                  const end = event.currentTarget.value;
                  setDraftRange((range) => ({ ...range, end }));
                }}
              />
            </label>
            <Button onClick={applyCustomRange}><Calendar size={15} aria-hidden="true" />{copy.applyRange}</Button>
          </div>
          {rangeError && <p role="alert" className="m-0 text-body-sm text-destructive">{rangeError}</p>}
        </section>
      )}

      {error ? <ErrorState message={error} onRetry={retry} /> : isLoading ? (
        <LoadingState message={copy.loading} />
      ) : data ? (
        <>
          <section aria-label={copy.keyMetrics} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <DashboardMetricCard
              title={copy.revenue}
              value={formatCurrency(revenueTotal)}
              detail={copy.revenueDetail(reportMonth)}
              icon={<Banknote size={16} />}
            />
            <DashboardMetricCard
              title={copy.checkIns}
              value={copy.checkInCount(data.checkInsToday.length)}
              detail={copy.checkInsDetail}
              icon={<LogIn size={16} />}
            />
            <DashboardMetricCard
              title={copy.trainingNow}
              value={`${currentActiveMembers.toLocaleString('vi-VN')} hội viên`}
              detail={copy.trainingNowDetail}
              icon={<Activity size={16} />}
            />
            <DashboardMetricCard
              title={copy.occupancy}
              value={`${occupancyRate.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`}
              detail=""
              supportingValue={`${currentActiveMembers} / ${capacity} ${copy.capacityUnit}`}
              progress={occupancyRate}
              icon={<Gauge size={16} />}
            />
          </section>

          <section aria-label="Biểu đồ doanh thu và tỷ lệ lấp đầy" className="grid grid-cols-1 items-stretch gap-3 xl:grid-cols-[3fr_2fr]">
            <Card title={copy.revenueTrend} subtitle={copy.revenueTrendDescription} style={{ padding: 16, borderRadius: 'var(--fl-radius-md)', boxShadow: 'none' }}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full border border-border bg-surface px-2 py-1 font-mono text-label-sm tabular-nums text-muted">{rangeLabel}</span>
              </div>
              {revenueHasData ? (
                <RevenueBarChart data={data.revenueSeries} formatValue={formatCurrency} />
              ) : (
                <EmptyState title={copy.revenueEmpty} description={copy.revenueEmptyDescription} />
              )}
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                <span className="font-mono text-label-sm tabular-nums text-muted">
                  {copy.revenueRefreshNote} {new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(renderTimestamp)}
                </span>
                <span className="text-label-sm text-muted">{copy.currencyUnit}</span>
              </div>
            </Card>

            <Card title={copy.occupancyTrend} subtitle={copy.occupancyTrendDescription} style={{ padding: 16, borderRadius: 'var(--fl-radius-md)', boxShadow: 'none' }}>
              <label className="sr-only" htmlFor="occupancy-date-select">{copy.occupancyDateLabel}</label>
              <select
                id="occupancy-date-select"
                aria-label={copy.occupancyDateLabel}
                className="mb-3 min-h-9 rounded-md border border-border bg-background px-2 text-label-sm"
                value={occupancyDate}
                onChange={(event) => setOccupancyDate(event.currentTarget.value)}
              >
                {occupancyDateOptions.map((date) => (
                  <option key={date} value={date}>{dateOptionLabel(date, today)}</option>
                ))}
              </select>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2">
                <span className="text-label-sm text-muted">
                  {occupancyDate === today ? `${copy.occupancyMode} (${new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(renderTimestamp)})` : fullDateLabel(occupancyDate)}
                </span>
                {occupancyPeak && <span className="font-mono text-label-sm tabular-nums text-on-background">{copy.occupancyPeak(Number(occupancyPeak.occupancyRate), occupancyPeak.hourSlot)}</span>}
              </div>
              {(data.hourlyOccupancy ?? []).length ? (
                <OccupancyLineChart data={data.hourlyOccupancy} />
              ) : (
                <EmptyState title={copy.noOccupancy} />
              )}
            </Card>
          </section>

          <Card style={{ padding: 0, borderRadius: 'var(--fl-radius-md)', boxShadow: 'none' }}>
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div className="flex items-center gap-2">
                <h2 className="m-0 text-title-lg font-semibold text-on-background">{copy.recentCheckIns}</h2>
                <Badge tone="neutral">{data.checkInsToday.length}</Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="relative">
                  <span className="sr-only">{copy.checkInsSearch}</span>
                  <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={15} />
                  <input
                    aria-label={copy.checkInsSearch}
                    className="min-h-9 w-56 rounded-md border border-border bg-background pl-9 pr-3 text-body-sm"
                    placeholder={copy.checkInsSearch}
                    value={search}
                    onChange={(event) => { setSearch(event.currentTarget.value); setCheckinPage(0); }}
                  />
                </label>
                <select
                  aria-label={copy.checkInsStatus}
                  className="min-h-9 rounded-md border border-border bg-background px-2 text-body-sm"
                  value={checkinFilter}
                  onChange={(event) => { setCheckinFilter(event.currentTarget.value); setCheckinPage(0); }}
                >
                  <option value="">{copy.allStatuses}</option>
                  <option value="active">{copy.activeStatus}</option>
                  <option value="completed">{copy.completedStatus}</option>
                </select>
                <Button variant="outline" size="sm" onClick={retry} aria-label={copy.refresh}>
                  <RefreshCw size={14} aria-hidden="true" />
                  <span>{copy.refresh}</span>
                </Button>
              </div>
            </header>
            <div>
              <DataTable
                columns={columns}
                rows={pageCheckIns}
                rowKey={(row) => row.macheckin}
                emptyMessage={copy.noCheckIns}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3">
              <span className="text-body-sm tabular-nums text-muted">
                {filteredCheckIns.length
                  ? copy.checkInRange(currentPage * CHECKIN_PAGE_SIZE + 1, currentPage * CHECKIN_PAGE_SIZE + pageCheckIns.length, filteredCheckIns.length)
                  : copy.checkInEmptyCount(data.checkInsToday.length)}
              </span>
              {filteredCheckIns.length > 0 && (
                <Pagination
                  page={currentPage}
                  pageCount={pageCount}
                  onPageChange={setCheckinPage}
                  labels={{ navigation: copy.recentCheckIns, previous: copy.previous, next: copy.next, pageOf: copy.pageOf }}
                />
              )}
            </div>
          </Card>
        </>
      ) : null}
    </div>
  );
}
