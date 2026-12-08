import '../../../styles/cal-portal.css';
import { useEffect, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Search,
  XCircle,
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
  Modal,
  type TableColumn,
} from '../../../components/ui';
import { formatIsoDateVn, getInitials, timeToDecimalHour, toIsoDate } from '../../../utils/formatters';
import { frontDeskApi } from '../services/frontDeskApi';
import type { MemberListItem } from '../types';
import { FrontDeskPtProvider } from './FrontDeskPtContext';
import {
  useFrontDeskPt,
  type PtBoardAppointment,
} from './frontDeskPtContextInstance';

const HOURS = Array.from({ length: 16 }, (_, i) => 6 + i); // 06:00 .. 21:00
const HOUR_HEIGHT = 54;
const WEEKDAY_VN = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

function formatWeekdayDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
  return `${WEEKDAY_VN[dt.getDay()] ?? ''}, ${formatIsoDateVn(iso)}`;
}

function getDbDayOfWeek(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  const jsDay = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1).getDay(); // 0=Sun..6=Sat
  return jsDay === 0 ? 8 : jsDay + 1; // 2=Mon..8=Sun
}

function FrontDeskPtContent() {
  const {
    data,
    loading,
    error,
    selectedDate,
    setSelectedDate,
    goToPrev,
    goToNext,
    goToToday,
    trainerFilter,
    setTrainerFilter,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    viewMode,
    setViewMode,
    selectedAppointment,
    setSelectedAppointment,
    actionLoading,
    actionError,
    clearActionError,
    bookAppointment,
    updateStatus,
    reschedule,
    refresh,
  } = useFrontDeskPt();

  const [todayIso] = useState<string>(() => toIsoDate(new Date()));
  const [nowTime] = useState<{ decimalHour: number; label: string }>(() => {
    const now = new Date();
    return {
      decimalHour: now.getHours() + now.getMinutes() / 60,
      label: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
    };
  });

  // Booking Modal state
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [bookMemberQuery, setBookMemberQuery] = useState('');
  const [bookMemberResults, setBookMemberResults] = useState<MemberListItem[]>([]);
  const [bookMember, setBookMember] = useState<MemberListItem | null>(null);
  const [bookTrainerId, setBookTrainerId] = useState('');
  const [bookDate, setBookDate] = useState(selectedDate);
  const [bookStart, setBookStart] = useState('09:00');
  const [bookEnd, setBookEnd] = useState('10:00');

  // Reschedule state inside Detail Drawer
  const [showReschedule, setShowReschedule] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleStart, setRescheduleStart] = useState('09:00');
  const [rescheduleEnd, setRescheduleEnd] = useState('10:00');

  useEffect(() => {
    if (!bookModalOpen || bookMemberQuery.trim().length === 0) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      frontDeskApi
        .listMembers({ search: bookMemberQuery, page: 1, pageSize: 5 })
        .then((res) => {
          if (!cancelled) setBookMemberResults(res.items);
        })
        .catch(() => {
          if (!cancelled) setBookMemberResults([]);
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [bookModalOpen, bookMemberQuery]);

  const trainers = data?.trainers ?? [];
  const visibleTrainers =
    trainerFilter === 'all' ? trainers : trainers.filter((t) => t.staffId === trainerFilter);
  const schedules = data?.schedules ?? [];
  const appointments = data?.items ?? [];
  const summary = data?.summary;
  const dbDow = getDbDayOfWeek(selectedDate);

  const openBookModal = (preset?: { staffId?: string; hour?: number }) => {
    clearActionError();
    setBookMember(null);
    setBookMemberQuery('');
    setBookMemberResults([]);
    setBookTrainerId(preset?.staffId ?? trainers[0]?.staffId ?? '');
    setBookDate(selectedDate);
    if (preset?.hour !== undefined) {
      setBookStart(`${String(preset.hour).padStart(2, '0')}:00`);
      setBookEnd(`${String(Math.min(22, preset.hour + 1)).padStart(2, '0')}:00`);
    } else {
      setBookStart('09:00');
      setBookEnd('10:00');
    }
    setBookModalOpen(true);
  };

  const openDetail = (app: PtBoardAppointment) => {
    clearActionError();
    setShowReschedule(false);
    setRescheduleDate(app.sessionDate);
    setRescheduleStart(app.startTime);
    setRescheduleEnd(app.endTime);
    setSelectedAppointment(app);
  };

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const staffId = bookTrainerId || trainers[0]?.staffId || '';
    if (!bookMember || !staffId) return;
    const ok = await bookAppointment({
      memberId: bookMember.memberId,
      staffId,
      sessionDate: bookDate,
      startTime: bookStart,
      endTime: bookEnd,
    });
    if (ok) setBookModalOpen(false);
  };

  const listColumns: readonly TableColumn<PtBoardAppointment>[] = [
    {
      key: 'sessionDate',
      header: 'Ngày tập',
      render: (r) => <span className="tabular-nums">{formatIsoDateVn(r.sessionDate)}</span>,
    },
    {
      key: 'time',
      header: 'Khung giờ',
      render: (r) => (
        <span className="tabular-nums" style={{ fontWeight: 600 }}>
          {r.startTime} – {r.endTime}
        </span>
      ),
    },
    {
      key: 'memberName',
      header: 'Hội viên',
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>{r.memberName}</div>
          <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
            {r.memberId} · {r.memberPhone}
          </div>
        </div>
      ),
    },
    {
      key: 'staffName',
      header: 'Huấn luyện viên',
      render: (r) => <span style={{ fontWeight: 500 }}>{r.staffName}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (r) => {
        if (r.status === 'Đã hoàn thành') return <Badge tone="success">Đã hoàn thành</Badge>;
        if (r.status === 'Hủy') return <Badge tone="danger">Đã hủy</Badge>;
        return <Badge tone="warning">Sắp diễn ra</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (r) => (
        <Button variant="outline" size="sm" onClick={() => openDetail(r)}>
          Chi tiết
        </Button>
      ),
    },
  ];

  const inputStyle = {
    padding: '7px 10px',
    borderRadius: 'var(--fl-radius-md)',
    border: '1px solid var(--fl-border)',
    backgroundColor: 'var(--fl-bg-surface)',
    fontSize: '0.8125rem',
  } as const;

  return (
    <div className="cal-portal flex flex-col gap-6 text-zinc-950">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="m-0 text-3xl font-bold tracking-tight text-zinc-950">Quản lý lịch hẹn PT</h1>
          <p className="mt-1.5 mb-0 text-base text-zinc-600">
            Theo dõi, đặt lịch và quản lý các buổi huấn luyện cá nhân tại chi nhánh.
          </p>
        </div>

        <button
          type="button"
          className="inline-flex items-center gap-2 h-11 px-5 rounded-xl border border-zinc-950 text-white text-[15px] font-semibold transition active:translate-y-px cal-shadow-btn-primary"
          onClick={() => openBookModal()}
        >
          <Plus size={17} />
          Đặt lịch hẹn
        </button>
      </div>

      {error && <ErrorState message={error} onRetry={refresh} />}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Tổng lịch hẹn</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
              <CalendarIcon size={17} />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-4xl font-bold tracking-tight text-zinc-950 tabular-nums">
              {loading && !summary ? '—' : (summary?.total ?? 0)}
            </span>
            <span className="text-sm font-medium text-zinc-600 tabular-nums">{formatIsoDateVn(selectedDate)}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Sắp diễn ra</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
              <Clock size={17} />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-4xl font-bold tracking-tight text-zinc-950 tabular-nums">
              {loading && !summary ? '—' : (summary?.upcoming ?? 0)}
            </span>
            <span className="text-sm font-medium text-zinc-600 tabular-nums">{formatIsoDateVn(selectedDate)}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Đã hoàn thành</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-700">
              <CheckCircle2 size={17} />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-4xl font-bold tracking-tight text-zinc-950 tabular-nums">
              {loading && !summary ? '—' : (summary?.completed ?? 0)}
            </span>
            <span className="text-sm font-medium text-zinc-600 tabular-nums">{formatIsoDateVn(selectedDate)}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Đã hủy</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 border border-red-300 text-red-700">
              <XCircle size={17} />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-4xl font-bold tracking-tight text-zinc-950 tabular-nums">
              {loading && !summary ? '—' : (summary?.cancelled ?? 0)}
            </span>
            <span className="text-sm font-medium text-zinc-600 tabular-nums">{formatIsoDateVn(selectedDate)}</span>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-300 bg-white text-zinc-950 hover:bg-zinc-100 hover:border-zinc-950 cal-shadow-btn-outline"
            onClick={goToPrev}
            aria-label="Trước"
          >
            <ChevronLeft size={17} />
          </button>
          <button
            type="button"
            className="inline-flex h-10 items-center px-4 rounded-xl border border-zinc-300 bg-white text-[15px] font-semibold text-zinc-950 hover:bg-zinc-100 hover:border-zinc-950 cal-shadow-btn-outline"
            onClick={goToToday}
          >
            Hôm nay
          </button>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-300 bg-white text-zinc-950 hover:bg-zinc-100 hover:border-zinc-950 cal-shadow-btn-outline"
            onClick={goToNext}
            aria-label="Sau"
          >
            <ChevronRight size={17} />
          </button>
          <input
            type="date"
            className="h-10 rounded-xl border border-zinc-300 bg-white px-3.5 text-[15px] font-medium text-zinc-950 focus:border-zinc-950 focus:outline-none"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            aria-label="Chọn ngày"
          />
          <span className="ml-1 text-base font-bold text-zinc-950">
            {formatWeekdayDate(selectedDate)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            className="h-10 rounded-xl border border-zinc-300 bg-white px-3.5 text-[15px] font-medium text-zinc-950 focus:border-zinc-950 focus:outline-none"
            value={trainerFilter}
            onChange={(e) => setTrainerFilter(e.target.value)}
            aria-label="Lọc huấn luyện viên"
          >
            <option value="all">Tất cả huấn luyện viên</option>
            {trainers.map((t) => (
              <option key={t.staffId} value={t.staffId}>
                {t.fullName}
              </option>
            ))}
          </select>

          <select
            className="h-10 rounded-xl border border-zinc-300 bg-white px-3.5 text-[15px] font-medium text-zinc-950 focus:border-zinc-950 focus:outline-none"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Lọc trạng thái"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="Đã đặt">Sắp diễn ra</option>
            <option value="Đã hoàn thành">Đã hoàn thành</option>
            <option value="Hủy">Đã hủy</option>
          </select>

          <div className="inline-flex items-center gap-1 rounded-xl bg-zinc-200/80 border border-zinc-300 p-1">
            {(
              [
                { id: 'day', label: 'Ngày' },
                { id: 'week', label: 'Tuần' },
                { id: 'list', label: 'Danh sách' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                className={`rounded-lg px-3.5 py-1.5 text-[15px] transition ${
                  viewMode === m.id
                    ? 'bg-white font-bold text-zinc-950 cal-shadow-segment'
                    : 'font-medium text-zinc-700 hover:text-zinc-950'
                }`}
                onClick={() => setViewMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm font-medium text-zinc-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-zinc-100 border-l-[3px] border-zinc-950" />
            Sắp diễn ra
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-emerald-100 border-l-[3px] border-emerald-600" />
            Đã hoàn thành
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-red-100 border-l-[3px] border-red-600" />
            Đã hủy
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm border border-zinc-300 cal-offshift" />
            Ngoài ca làm việc
          </span>
        </div>
        <span className="font-semibold text-zinc-700">
          {data ? `${data.branchName} · ${data.openTime} – ${data.closeTime}` : '06:00 – 22:00'}
        </span>
      </div>

      {/* Main Board */}
      {loading && !data ? (
        <LoadingState message="Đang tải lịch hẹn PT..." />
      ) : viewMode === 'day' ? (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <div style={{ minWidth: `${Math.max(680, 68 + visibleTrainers.length * 240)}px`, position: 'relative' }}>
              {/* Trainer Columns Header */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `68px repeat(${Math.max(1, visibleTrainers.length)}, 1fr)`,
                  borderBottom: '1px solid var(--fl-border)',
                  backgroundColor: 'var(--fl-bg-canvas)',
                }}
              >
                <div style={{ padding: '14px 8px', textAlign: 'center', fontSize: '0.75rem', fontWeight: 600, color: 'var(--fl-text-muted)' }}>
                  Giờ
                </div>
                {visibleTrainers.length === 0 ? (
                  <div style={{ padding: '14px', textAlign: 'center', fontSize: '0.8125rem', color: 'var(--fl-text-muted)', borderLeft: '1px solid var(--fl-border)' }}>
                    Chưa có HLV thuộc chi nhánh
                  </div>
                ) : (
                  visibleTrainers.map((pt) => (
                    <div
                      key={pt.staffId}
                      style={{
                        padding: '12px 14px',
                        borderLeft: '1px solid var(--fl-border)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                      }}
                    >
                      <div
                        style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: 'var(--fl-radius-full)',
                          backgroundColor: '#18181b',
                          color: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          flexShrink: 0,
                        }}
                      >
                        {getInitials(pt.fullName)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{pt.fullName}</div>
                        <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--fl-text-muted)' }}>
                          {pt.staffId} · {pt.phone}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Time Grid Body */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `68px repeat(${Math.max(1, visibleTrainers.length)}, 1fr)`,
                  position: 'relative',
                }}
              >
                {/* Current time red line across all columns */}
                {selectedDate === todayIso && nowTime.decimalHour >= 6 && nowTime.decimalHour <= 22 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: `${(nowTime.decimalHour - 6) * HOUR_HEIGHT}px`,
                      left: 0,
                      right: 0,
                      zIndex: 15,
                      pointerEvents: 'none',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    <span
                      className="tabular-nums"
                      style={{
                        backgroundColor: '#dc2626',
                        color: '#ffffff',
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        padding: '2px 6px',
                        borderRadius: 'var(--fl-radius-full)',
                        marginLeft: '8px',
                      }}
                    >
                      {nowTime.label}
                    </span>
                    <div style={{ flex: 1, height: '2px', backgroundColor: '#dc2626' }} />
                  </div>
                )}

                {/* Hour column */}
                <div>
                  {HOURS.map((h) => (
                    <div
                      key={h}
                      className="tabular-nums"
                      style={{
                        height: `${HOUR_HEIGHT}px`,
                        padding: '6px 10px',
                        fontSize: '0.75rem',
                        color: 'var(--fl-text-muted)',
                        textAlign: 'right',
                        borderBottom: '1px solid var(--fl-border)',
                      }}
                    >
                      {String(h).padStart(2, '0')}:00
                    </div>
                  ))}
                </div>

                {/* Trainer columns */}
                {visibleTrainers.map((pt) => {
                  const ptShifts = schedules.filter((s) => s.staffId === pt.staffId && s.dayOfWeek === dbDow);
                  const ptApps = appointments.filter((a) => a.staffId === pt.staffId && a.sessionDate === selectedDate);

                  return (
                    <div
                      key={pt.staffId}
                      style={{
                        position: 'relative',
                        borderLeft: '1px solid var(--fl-border)',
                        height: `${HOURS.length * HOUR_HEIGHT}px`,
                      }}
                    >
                      {HOURS.map((h) => {
                        const inShift =
                          ptShifts.length === 0 ||
                          ptShifts.some((s) => h >= timeToDecimalHour(s.startTime) && h < timeToDecimalHour(s.endTime));
                        return (
                          <button
                            key={h}
                            type="button"
                            className={`block w-full border-0 border-b border-zinc-200 p-0 cursor-pointer text-xs font-medium text-zinc-600 transition ${
                              inShift ? 'bg-white hover:bg-zinc-950/5' : 'cal-offshift'
                            }`}
                            onClick={() => openBookModal({ staffId: pt.staffId, hour: h })}
                            aria-label={`Đặt lịch với ${pt.fullName} lúc ${String(h).padStart(2, '0')}:00`}
                            style={{ height: `${HOUR_HEIGHT}px` }}
                          >
                            {!inShift && h % 2 === 0 ? 'Ngoài ca' : ''}
                          </button>
                        );
                      })}

                      {ptApps.map((app) => {
                        const startH = timeToDecimalHour(app.startTime);
                        const endH = timeToDecimalHour(app.endTime);
                        const top = Math.max(0, (startH - 6) * HOUR_HEIGHT);
                        const height = Math.max(44, (endH - startH) * HOUR_HEIGHT - 4);
                        const palette =
                          app.status === 'Đã hoàn thành'
                            ? { bg: 'var(--fl-success-soft)', border: 'var(--fl-success)', text: '#166534' }
                            : app.status === 'Hủy'
                              ? { bg: 'var(--fl-danger-soft)', border: 'var(--fl-danger)', text: '#991b1b' }
                              : { bg: '#f4f4f5', border: '#18181b', text: '#18181b' };

                        return (
                          <button
                            key={app.appointmentId}
                            type="button"
                            className="rounded-lg transition hover:-translate-y-0.5 cal-shadow-event"
                            onClick={() => openDetail(app)}
                            style={{
                              position: 'absolute',
                              top: `${top + 2}px`,
                              left: '6px',
                              right: '6px',
                              height: `${height}px`,
                              backgroundColor: palette.bg,
                              border: `1px solid ${palette.border}`,
                              borderLeftWidth: '3px',
                              borderRadius: 'var(--fl-radius-sm)',
                              padding: '6px 10px',
                              textAlign: 'left',
                              cursor: 'pointer',
                              color: palette.text,
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'flex-start',
                              gap: '8px',
                              overflow: 'hidden',
                            }}
                          >
                            <div>
                              <div className="tabular-nums" style={{ fontSize: '0.72rem', fontWeight: 600 }}>
                                {app.startTime} – {app.endTime}
                              </div>
                              <div style={{ fontSize: '0.8125rem', fontWeight: 700, marginTop: '2px' }}>
                                {app.memberName}
                              </div>
                            </div>
                            <span style={{ fontSize: '0.7rem', fontWeight: 600, whiteSpace: 'nowrap' }}>
                              {app.status === 'Đã đặt' ? 'Sắp diễn ra' : app.status}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '14px', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>
              {viewMode === 'week' ? 'Lịch hẹn PT trong tuần' : 'Danh sách & lịch sử tập PT'}
            </h2>
            <div style={{ position: 'relative', width: '260px' }}>
              <Search size={14} color="var(--fl-text-muted)" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã HV, họ tên hoặc SĐT..."
                style={{ ...inputStyle, width: '100%', paddingLeft: '30px' }}
              />
            </div>
          </div>

          <DataTable
            columns={listColumns}
            rows={appointments}
            rowKey={(r) => r.appointmentId}
            emptyMessage="Không có lịch hẹn PT phù hợp."
          />
        </Card>
      )}

      {/* Book Appointment Modal (calls sp_dat_lich_hen_pt) */}
      <Modal open={bookModalOpen} title="Đặt lịch hẹn PT cho hội viên" onClose={() => setBookModalOpen(false)}>
        <form onSubmit={(e) => void handleBookSubmit(e)} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {actionError && <ErrorState message={actionError} />}

          <FormField label="Tìm & chọn hội viên (có gói PT 1-1 còn buổi) *" htmlFor="book-member-q">
            <div style={{ position: 'relative' }}>
              <input
                id="book-member-q"
                type="search"
                value={bookMember ? `${bookMember.fullName} (${bookMember.memberId})` : bookMemberQuery}
                onChange={(e) => {
                  setBookMember(null);
                  setBookMemberQuery(e.target.value);
                }}
                placeholder="Nhập tên, SĐT hoặc mã hội viên..."
                style={{ ...inputStyle, width: '100%' }}
                required
              />
              {!bookMember && bookMemberResults.length > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 4px)',
                    left: 0,
                    right: 0,
                    backgroundColor: '#ffffff',
                    border: '1px solid var(--fl-border-strong)',
                    borderRadius: 'var(--fl-radius-md)',
                    boxShadow: 'var(--fl-shadow-md)',
                    zIndex: 30,
                  }}
                >
                  {bookMemberResults.map((m) => (
                    <button
                      key={m.memberId}
                      type="button"
                      onClick={() => {
                        setBookMember(m);
                        setBookMemberResults([]);
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '8px 10px',
                        border: 'none',
                        borderBottom: '1px solid var(--fl-border)',
                        background: 'transparent',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.8125rem',
                      }}
                    >
                      <span>
                        <strong>{m.fullName}</strong> ({m.memberId})
                      </span>
                      <Badge tone={m.ptSessionsRemaining > 0 ? 'success' : 'neutral'}>
                        {m.ptSessionsRemaining} buổi PT
                      </Badge>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </FormField>

          <FormField label="Huấn luyện viên *" htmlFor="book-trainer">
            <select
              id="book-trainer"
              value={bookTrainerId || trainers[0]?.staffId || ''}
              onChange={(e) => setBookTrainerId(e.target.value)}
              style={{ ...inputStyle, width: '100%' }}
            >
              {trainers.map((t) => (
                <option key={t.staffId} value={t.staffId}>
                  {t.fullName} ({t.staffId})
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Ngày tập *" htmlFor="book-date">
            <input
              id="book-date"
              type="date"
              value={bookDate}
              onChange={(e) => setBookDate(e.target.value)}
              style={{ ...inputStyle, width: '100%' }}
              required
            />
          </FormField>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <FormField label="Giờ bắt đầu *" htmlFor="book-start">
              <input
                id="book-start"
                type="time"
                value={bookStart}
                onChange={(e) => setBookStart(e.target.value)}
                style={{ ...inputStyle, width: '100%' }}
                required
              />
            </FormField>
            <FormField label="Giờ kết thúc *" htmlFor="book-end">
              <input
                id="book-end"
                type="time"
                value={bookEnd}
                onChange={(e) => setBookEnd(e.target.value)}
                style={{ ...inputStyle, width: '100%' }}
                required
              />
            </FormField>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
            <Button type="button" variant="outline" onClick={() => setBookModalOpen(false)} disabled={actionLoading}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" loading={actionLoading} disabled={!bookMember}>
              Xác nhận đặt lịch
            </Button>
          </div>
        </form>
      </Modal>

      {/* Appointment Detail Drawer */}
      <Drawer
        open={Boolean(selectedAppointment)}
        title={selectedAppointment ? `Lịch hẹn ${selectedAppointment.appointmentId}` : 'Chi tiết lịch hẹn'}
        onClose={() => setSelectedAppointment(null)}
      >
        {selectedAppointment && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '0.875rem' }}>
            {actionError && <ErrorState message={actionError} />}

            <div style={{ padding: '12px', borderRadius: 'var(--fl-radius-md)', backgroundColor: 'var(--fl-bg-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600 }}>{selectedAppointment.memberName}</div>
                <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
                  {selectedAppointment.memberId} · {selectedAppointment.memberPhone}
                </div>
              </div>
              <Badge
                tone={
                  selectedAppointment.status === 'Đã hoàn thành'
                    ? 'success'
                    : selectedAppointment.status === 'Hủy'
                      ? 'danger'
                      : 'warning'
                }
              >
                {selectedAppointment.status === 'Đã đặt' ? 'Sắp diễn ra' : selectedAppointment.status}
              </Badge>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Huấn luyện viên</div>
                <div style={{ fontWeight: 600 }}>{selectedAppointment.staffName}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Ngày & giờ tập</div>
                <div className="tabular-nums" style={{ fontWeight: 600 }}>
                  {formatIsoDateVn(selectedAppointment.sessionDate)} · {selectedAppointment.startTime}–{selectedAppointment.endTime}
                </div>
              </div>
            </div>

            {selectedAppointment.status === 'Đã đặt' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid var(--fl-border)', paddingTop: '14px' }}>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Button
                    variant="primary"
                    loading={actionLoading}
                    onClick={() => void updateStatus(selectedAppointment.appointmentId, 'Đã hoàn thành')}
                    style={{ flex: 1 }}
                  >
                    Xác nhận hoàn thành
                  </Button>
                  <Button
                    variant="danger"
                    loading={actionLoading}
                    onClick={() => void updateStatus(selectedAppointment.appointmentId, 'Hủy')}
                  >
                    Hủy lịch
                  </Button>
                </div>

                {!showReschedule ? (
                  <Button variant="outline" size="sm" onClick={() => setShowReschedule(true)}>
                    Dời lịch hẹn (sp_doi_lich_hen_pt)
                  </Button>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '12px', border: '1px solid var(--fl-border)', borderRadius: 'var(--fl-radius-md)' }}>
                    <FormField label="Ngày mới" htmlFor="fd-resc-date">
                      <input
                        id="fd-resc-date"
                        type="date"
                        value={rescheduleDate}
                        onChange={(e) => setRescheduleDate(e.target.value)}
                        style={{ ...inputStyle, width: '100%' }}
                      />
                    </FormField>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <FormField label="Bắt đầu" htmlFor="fd-resc-start">
                        <input
                          id="fd-resc-start"
                          type="time"
                          value={rescheduleStart}
                          onChange={(e) => setRescheduleStart(e.target.value)}
                          style={{ ...inputStyle, width: '100%' }}
                        />
                      </FormField>
                      <FormField label="Kết thúc" htmlFor="fd-resc-end">
                        <input
                          id="fd-resc-end"
                          type="time"
                          value={rescheduleEnd}
                          onChange={(e) => setRescheduleEnd(e.target.value)}
                          style={{ ...inputStyle, width: '100%' }}
                        />
                      </FormField>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <Button
                        variant="primary"
                        size="sm"
                        loading={actionLoading}
                        onClick={() =>
                          void reschedule(
                            selectedAppointment.appointmentId,
                            rescheduleDate,
                            rescheduleStart,
                            rescheduleEnd,
                          )
                        }
                        style={{ flex: 1 }}
                      >
                        Lưu lịch mới
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setShowReschedule(false)}>
                        Đóng
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}

export function FrontDeskPtPage() {
  return (
    <FrontDeskPtProvider>
      <FrontDeskPtContent />
    </FrontDeskPtProvider>
  );
}
