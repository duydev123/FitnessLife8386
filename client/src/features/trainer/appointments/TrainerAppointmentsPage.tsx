import '../../../styles/cal-portal.css';
import { useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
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
  type TableColumn,
} from '../../../components/ui';
import { timeToDecimalHour, toIsoDate } from '../../../utils/formatters';
import { DAY_OF_WEEK_LABELS, type PtAppointmentItem, type PtScheduleItem } from '../types';
import { TrainerAppointmentsProvider } from './TrainerAppointmentsContext';
import { useTrainerAppointments } from './trainerAppointmentsContextInstance';

const HOURS = Array.from({ length: 16 }, (_, i) => 6 + i); // 06:00 .. 21:00
const HOUR_HEIGHT = 48;

function formatDdMm(d: Date): string {
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatDdMmYyyy(d: Date): string {
  return `${formatDdMm(d)}/${d.getFullYear()}`;
}

function isHourInShift(hour: number, dayShifts: PtScheduleItem[]): boolean {
  return dayShifts.some((s) => {
    const startH = timeToDecimalHour(s.startTime);
    const endH = timeToDecimalHour(s.endTime);
    return hour >= startH && hour < endH;
  });
}

function TrainerAppointmentsContent() {
  const {
    data,
    loading,
    error,
    weekStart,
    goToPrevWeek,
    goToNextWeek,
    goToToday,
    statusFilter,
    setStatusFilter,
    viewMode,
    setViewMode,
    selectedAppointment,
    setSelectedAppointment,
    actionLoading,
    actionError,
    clearActionError,
    updateStatus,
    reschedule,
    refresh,
  } = useTrainerAppointments();

  const [todayIso] = useState<string>(() => toIsoDate(new Date()));
  const [nowTimeInfo] = useState<{ decimalHour: number; label: string }>(() => {
    const now = new Date();
    return {
      decimalHour: now.getHours() + now.getMinutes() / 60,
      label: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
    };
  });

  const [showReschedule, setShowReschedule] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleStart, setRescheduleStart] = useState('09:00');
  const [rescheduleEnd, setRescheduleEnd] = useState('10:00');

  const openAppointmentDetail = (app: PtAppointmentItem) => {
    clearActionError();
    setShowReschedule(false);
    setRescheduleDate(app.sessionDate);
    setRescheduleStart(app.startTime);
    setRescheduleEnd(app.endTime);
    setSelectedAppointment(app);
  };
  const weekDays = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + idx);
    return {
      date: d,
      iso: toIsoDate(d),
      dayOfWeek: idx + 2, // 2=Mon .. 8=Sun
      label: DAY_OF_WEEK_LABELS[idx + 2] ?? '',
      ddmm: formatDdMm(d),
      isToday: toIsoDate(d) === todayIso,
    };
  });

  const weekEnd = weekDays[6]?.date ?? weekStart;
  const summary = data?.summary;
  const appointments = data?.items ?? [];
  const schedules = data?.schedules ?? [];

  const listColumns: readonly TableColumn<PtAppointmentItem>[] = [
    {
      key: 'sessionDate',
      header: 'Ngày tập',
      render: (r) => <span className="tabular-nums">{r.sessionDate.split('-').reverse().join('/')}</span>,
    },
    {
      key: 'time',
      header: 'Khung giờ',
      render: (r) => (
        <span className="tabular-nums" style={{ fontWeight: 500 }}>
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
      key: 'packageName',
      header: 'Gói tập',
      render: (r) => <span>{r.packageName ?? r.subscriptionId ?? '—'}</span>,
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
        <Button
          variant="outline"
          size="sm"
          onClick={() => openAppointmentDetail(r)}
        >
          Chi tiết
        </Button>
      ),
    },
  ];

  return (
    <div className="cal-portal flex flex-col gap-6 text-zinc-950">
      {/* Header */}
      <div>
        <h1 className="m-0 text-3xl font-bold tracking-tight text-zinc-950">Lịch dạy cá nhân</h1>
        <p className="mt-1.5 mb-0 text-base text-zinc-600">
          Theo dõi lịch hẹn và cập nhật kết quả các buổi huấn luyện cá nhân của bạn.
        </p>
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
            <span className="text-sm font-medium text-zinc-600">Trong tuần</span>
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
            <span className="text-sm font-medium text-zinc-600">Chờ thực hiện</span>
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
            <span className="text-sm font-medium text-zinc-600">Đã xác nhận</span>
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
            <span className="text-sm font-medium text-zinc-600">Trong tuần</span>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-300 bg-white text-zinc-950 hover:bg-zinc-100 hover:border-zinc-950 cal-shadow-btn-outline"
            onClick={goToPrevWeek}
            aria-label="Tuần trước"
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
            onClick={goToNextWeek}
            aria-label="Tuần sau"
          >
            <ChevronRight size={17} />
          </button>
          <span className="ml-1.5 text-base font-bold text-zinc-950 tabular-nums">
            {formatDdMmYyyy(weekStart)} – {formatDdMmYyyy(weekEnd)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            className="h-10 rounded-xl border border-zinc-300 bg-white px-3.5 text-[15px] font-medium text-zinc-950 focus:border-zinc-950 focus:outline-none"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Lọc trạng thái lịch hẹn"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="Đã đặt">Sắp diễn ra</option>
            <option value="Đã hoàn thành">Đã hoàn thành</option>
            <option value="Hủy">Đã hủy</option>
          </select>

          <div className="inline-flex items-center gap-1 rounded-xl bg-zinc-200/80 border border-zinc-300 p-1">
            <button
              type="button"
              className={`rounded-lg px-3.5 py-1.5 text-[15px] transition ${
                viewMode === 'week'
                  ? 'bg-white font-bold text-zinc-950 cal-shadow-segment'
                  : 'font-medium text-zinc-700 hover:text-zinc-950'
              }`}
              onClick={() => setViewMode('week')}
            >
              Lịch tuần
            </button>
            <button
              type="button"
              className={`rounded-lg px-3.5 py-1.5 text-[15px] transition ${
                viewMode === 'list'
                  ? 'bg-white font-bold text-zinc-950 cal-shadow-segment'
                  : 'font-medium text-zinc-700 hover:text-zinc-950'
              }`}
              onClick={() => setViewMode('list')}
            >
              Danh sách lịch hẹn
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', fontSize: '0.75rem', color: 'var(--fl-text-muted)', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#f1f5f9', borderLeft: '3px solid #18181b' }} />
            Sắp diễn ra
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: 'var(--fl-success-soft)', borderLeft: '3px solid var(--fl-success)' }} />
            Đã hoàn thành
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: 'var(--fl-danger-soft)', borderLeft: '3px solid var(--fl-danger)' }} />
            Đã hủy
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#f1f5f9', border: '1px solid var(--fl-border)' }} />
            Ngoài ca làm việc
          </span>
        </div>
        <span>Nhấp vào lịch hẹn để xem chi tiết hoặc cập nhật trạng thái</span>
      </div>

      {/* Calendar or List */}
      {loading && !data ? (
        <LoadingState message="Đang tải lịch dạy..." />
      ) : viewMode === 'week' ? (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <div style={{ minWidth: '840px' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '64px repeat(7, 1fr)',
                  borderBottom: '1px solid var(--fl-border)',
                  backgroundColor: 'var(--fl-bg-canvas)',
                }}
              >
                <div style={{ padding: '12px 8px', textAlign: 'center', fontSize: '0.75rem', color: 'var(--fl-text-muted)', fontWeight: 600 }}>
                  Giờ
                </div>
                {weekDays.map((day) => (
                  <div
                    key={day.iso}
                    style={{
                      padding: '10px 6px',
                      textAlign: 'center',
                      borderLeft: '1px solid var(--fl-border)',
                    }}
                  >
                    <div style={{ fontSize: '0.8125rem', fontWeight: 600 }}>{day.label}</div>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '2px', fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
                      <span className="tabular-nums">{day.ddmm}</span>
                      {day.isToday && (
                        <span
                          style={{
                            padding: '1px 6px',
                            borderRadius: 'var(--fl-radius-full)',
                            backgroundColor: '#18181b',
                            color: '#ffffff',
                            fontSize: '0.6875rem',
                            fontWeight: 600,
                          }}
                        >
                          Hôm nay
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '64px repeat(7, 1fr)' }}>
                <div>
                  {HOURS.map((h) => (
                    <div
                      key={h}
                      className="tabular-nums"
                      style={{
                        height: `${HOUR_HEIGHT}px`,
                        padding: '4px 8px',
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

                {weekDays.map((day) => {
                  const dayShifts = schedules.filter((s) => s.dayOfWeek === day.dayOfWeek);
                  const dayApps = appointments.filter((a) => a.sessionDate === day.iso);

                  return (
                    <div
                      key={day.iso}
                      style={{
                        position: 'relative',
                        borderLeft: '1px solid var(--fl-border)',
                        height: `${HOURS.length * HOUR_HEIGHT}px`,
                      }}
                    >
                      {HOURS.map((h) => {
                        const inShift = schedules.length === 0 || isHourInShift(h, dayShifts);
                        return (
                          <div
                            key={h}
                            className={`border-b border-zinc-200 ${inShift ? 'bg-white' : 'cal-offshift'}`}
                            style={{ height: `${HOUR_HEIGHT}px` }}
                          />
                        );
                      })}

                      {day.isToday &&
                        nowTimeInfo.decimalHour >= 6 &&
                        nowTimeInfo.decimalHour <= 22 && (
                          <div
                            style={{
                              position: 'absolute',
                              top: `${(nowTimeInfo.decimalHour - 6) * HOUR_HEIGHT}px`,
                              left: 0,
                              right: 0,
                              zIndex: 10,
                              pointerEvents: 'none',
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            <span
                              style={{
                                width: '7px',
                                height: '7px',
                                borderRadius: '50%',
                                backgroundColor: '#dc2626',
                                marginLeft: '-3.5px',
                              }}
                            />
                            <div style={{ flex: 1, height: '2px', backgroundColor: '#dc2626' }} />
                            <span
                              className="tabular-nums"
                              style={{
                                backgroundColor: '#dc2626',
                                color: '#ffffff',
                                fontSize: '0.65rem',
                                fontWeight: 600,
                                padding: '1px 5px',
                                borderRadius: 'var(--fl-radius-full)',
                                marginRight: '4px',
                              }}
                            >
                              {nowTimeInfo.label}
                            </span>
                          </div>
                        )}

                      {dayApps.map((app) => {
                        const startH = timeToDecimalHour(app.startTime);
                        const endH = timeToDecimalHour(app.endTime);
                        const top = Math.max(0, (startH - 6) * HOUR_HEIGHT);
                        const height = Math.max(36, (endH - startH) * HOUR_HEIGHT - 4);

                        const palette =
                          app.status === 'Đã hoàn thành'
                            ? { bg: 'var(--fl-success-soft)', border: 'var(--fl-success)', text: '#166534' }
                            : app.status === 'Hủy'
                              ? { bg: 'var(--fl-danger-soft)', border: 'var(--fl-danger)', text: '#991b1b' }
                              : { bg: '#f1f5f9', border: '#18181b', text: '#0f172a' };

                        return (
                          <button
                            key={app.appointmentId}
                            type="button"
                            className="rounded-lg transition hover:-translate-y-0.5 cal-shadow-event"
                            onClick={() => openAppointmentDetail(app)}
                            style={{
                              position: 'absolute',
                              top: `${top + 2}px`,
                              left: '4px',
                              right: '4px',
                              height: `${height}px`,
                              backgroundColor: palette.bg,
                              border: `1px solid ${palette.border}`,
                              borderLeftWidth: '3px',
                              borderRadius: 'var(--fl-radius-sm)',
                              padding: '4px 6px',
                              textAlign: 'left',
                              cursor: 'pointer',
                              overflow: 'hidden',
                              color: palette.text,
                            }}
                          >
                            <div className="tabular-nums" style={{ fontSize: '0.7rem', fontWeight: 600 }}>
                              {app.startTime} – {app.endTime}
                            </div>
                            <div style={{ fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {app.memberName}
                            </div>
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
        <Card title="Danh sách lịch hẹn trong tuần">
          <DataTable
            columns={listColumns}
            rows={appointments}
            rowKey={(r) => r.appointmentId}
            emptyMessage="Không có lịch hẹn nào trong tuần này."
          />
        </Card>
      )}

      {/* Appointment Detail Drawer */}
      <Drawer
        open={Boolean(selectedAppointment)}
        title={selectedAppointment ? `Lịch hẹn ${selectedAppointment.appointmentId}` : 'Chi tiết lịch hẹn'}
        onClose={() => setSelectedAppointment(null)}
      >
        {selectedAppointment && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '0.875rem' }}>
            {actionError && <ErrorState message={actionError} />}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', borderRadius: 'var(--fl-radius-md)', backgroundColor: 'var(--fl-bg-subtle)' }}>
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
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Ngày tập</div>
                <div className="tabular-nums" style={{ fontWeight: 600 }}>
                  {selectedAppointment.sessionDate.split('-').reverse().join('/')}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Khung giờ</div>
                <div className="tabular-nums" style={{ fontWeight: 600 }}>
                  {selectedAppointment.startTime} – {selectedAppointment.endTime}
                </div>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Gói PT áp dụng</div>
                <div style={{ fontWeight: 500 }}>
                  {selectedAppointment.packageName ?? '—'} {selectedAppointment.subscriptionId ? `(${selectedAppointment.subscriptionId})` : ''}
                </div>
              </div>
            </div>

            {selectedAppointment.status === 'Đã đặt' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid var(--fl-border)', paddingTop: '14px' }}>
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
                  Khi xác nhận <strong>Đã hoàn thành</strong>, hệ thống sẽ tự động trừ 1 buổi còn lại trong gói PT của hội viên.
                </p>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Button
                    variant="primary"
                    loading={actionLoading}
                    onClick={() => void updateStatus(selectedAppointment.appointmentId, 'Đã hoàn thành')}
                    style={{ flex: 1 }}
                  >
                    Xác nhận đã hoàn thành
                  </Button>
                  <Button
                    variant="danger"
                    loading={actionLoading}
                    onClick={() => void updateStatus(selectedAppointment.appointmentId, 'Hủy')}
                  >
                    Hủy buổi
                  </Button>
                </div>

                {!showReschedule ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowReschedule(true)}
                    style={{ width: '100%' }}
                  >
                    Dời lịch hẹn
                  </Button>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '12px', borderRadius: 'var(--fl-radius-md)', border: '1px solid var(--fl-border)' }}>
                    <div style={{ fontWeight: 600 }}>Dời sang khung giờ mới</div>
                    <FormField label="Ngày tập mới" htmlFor="reschedule-date">
                      <input
                        id="reschedule-date"
                        type="date"
                        value={rescheduleDate}
                        onChange={(e) => setRescheduleDate(e.target.value)}
                        style={{ padding: '7px 10px', borderRadius: 'var(--fl-radius-md)', border: '1px solid var(--fl-border)' }}
                      />
                    </FormField>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <FormField label="Bắt đầu" htmlFor="reschedule-start">
                        <input
                          id="reschedule-start"
                          type="time"
                          value={rescheduleStart}
                          onChange={(e) => setRescheduleStart(e.target.value)}
                          style={{ padding: '7px 10px', borderRadius: 'var(--fl-radius-md)', border: '1px solid var(--fl-border)' }}
                        />
                      </FormField>
                      <FormField label="Kết thúc" htmlFor="reschedule-end">
                        <input
                          id="reschedule-end"
                          type="time"
                          value={rescheduleEnd}
                          onChange={(e) => setRescheduleEnd(e.target.value)}
                          style={{ padding: '7px 10px', borderRadius: 'var(--fl-radius-md)', border: '1px solid var(--fl-border)' }}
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

export function TrainerAppointmentsPage() {
  return (
    <TrainerAppointmentsProvider>
      <TrainerAppointmentsContent />
    </TrainerAppointmentsProvider>
  );
}
