import { useState } from 'react';
import { CalendarDays, Clock, Layers, Plus } from 'lucide-react';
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
import { DAY_OF_WEEK_LABELS, type PtScheduleItem } from '../types';
import { TrainerScheduleProvider } from './TrainerScheduleContext';
import { useTrainerSchedule } from './trainerScheduleContextInstance';

const DAYS = [2, 3, 4, 5, 6, 7, 8] as const;
const HOURS = Array.from({ length: 16 }, (_, i) => 6 + i); // 06:00 .. 21:00
const HOUR_HEIGHT = 44;

function timeToDecimalHour(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  return Number(hStr ?? 0) + Number(mStr ?? 0) / 60;
}

function TrainerScheduleContent() {
  const {
    data,
    loading,
    error,
    viewMode,
    setViewMode,
    createModalOpen,
    setCreateModalOpen,
    selectedShift,
    setSelectedShift,
    actionLoading,
    actionError,
    clearActionError,
    createShift,
    updateShiftTime,
    toggleShiftStatus,
    deleteShift,
    refresh,
  } = useTrainerSchedule();

  const [dayOfWeek, setDayOfWeek] = useState<number>(2);
  const [startTime, setStartTime] = useState<string>('08:00');
  const [endTime, setEndTime] = useState<string>('11:00');

  const [editDay, setEditDay] = useState<number>(2);
  const [editStart, setEditStart] = useState<string>('08:00');
  const [editEnd, setEditEnd] = useState<string>('11:00');

  const openShiftDetail = (shift: PtScheduleItem) => {
    clearActionError();
    setEditDay(shift.dayOfWeek);
    setEditStart(shift.startTime);
    setEditEnd(shift.endTime);
    setSelectedShift(shift);
  };

  const openQuickCreateAtCell = (day: number, hour: number) => {
    clearActionError();
    const startStr = `${String(hour).padStart(2, '0')}:00`;
    const endHour = Math.min(22, hour + 2);
    const endStr = `${String(endHour).padStart(2, '0')}:00`;
    setDayOfWeek(day);
    setStartTime(startStr);
    setEndTime(endStr);
    setCreateModalOpen(true);
  };

  const shifts = data?.items ?? [];
  const activeShifts = shifts.filter((s) => s.status === 'Đang áp dụng');
  const summary = data?.summary;

  const listColumns: readonly TableColumn<PtScheduleItem>[] = [
    {
      key: 'dayOfWeek',
      header: 'Thứ trong tuần',
      render: (r) => <span style={{ fontWeight: 600 }}>{DAY_OF_WEEK_LABELS[r.dayOfWeek] ?? `Thứ ${r.dayOfWeek}`}</span>,
    },
    {
      key: 'time',
      header: 'Khung giờ',
      render: (r) => (
        <span className="tabular-nums">
          {r.startTime} – {r.endTime}
        </span>
      ),
    },
    {
      key: 'durationHours',
      header: 'Thời lượng',
      render: (r) => <span className="tabular-nums">{r.durationHours} giờ</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (r) =>
        r.status === 'Đang áp dụng' ? (
          <Badge tone="success">Đang áp dụng</Badge>
        ) : (
          <Badge tone="neutral">Ngừng áp dụng</Badge>
        ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (r) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => openShiftDetail(r)}
        >
          Chi tiết
        </Button>
      ),
    },
  ];

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createShift(dayOfWeek, startTime, endTime);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
            Đăng ký ca làm việc
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: 'var(--fl-text-muted)' }}>
            Thiết lập lịch làm việc cố định trong tuần để hội viên có thể đặt lịch tập cá nhân.
          </p>
        </div>

        <Button
          variant="primary"
          style={{ backgroundColor: '#18181b' }}
          onClick={() => {
            clearActionError();
            setCreateModalOpen(true);
          }}
        >
          <Plus size={15} />
          Thêm ca làm việc
        </Button>
      </div>

      {error && <ErrorState message={error} onRetry={refresh} />}

      {/* 3 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Số ngày làm việc trong tuần</span>
            <CalendarDays size={16} color="var(--fl-text-muted)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '10px' }}>
            <span className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
              {loading && !summary ? '—' : `${summary?.workingDaysCount ?? 0} ngày`}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Cố định hàng tuần</span>
          </div>
        </Card>

        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Tổng số ca làm việc</span>
            <Layers size={16} color="var(--fl-text-muted)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '10px' }}>
            <span className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
              {loading && !summary ? '—' : `${summary?.totalShiftsCount ?? 0} ca`}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
              Tại {data?.branchName ?? 'chi nhánh'}
            </span>
          </div>
        </Card>

        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Tổng giờ làm việc mỗi tuần</span>
            <Clock size={16} color="var(--fl-text-muted)" />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: '10px' }}>
            <span className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
              {loading && !summary ? '—' : `${summary?.totalWeeklyHours ?? 0} giờ`}
            </span>
            <span className="tabular-nums" style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
              {data ? `${data.openTime} – ${data.closeTime}` : '06:00 – 22:00'}
            </span>
          </div>
        </Card>
      </div>

      {/* View Switcher & Legend */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', borderBottom: '1px solid var(--fl-border)', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '20px' }}>
          <button
            type="button"
            onClick={() => setViewMode('week')}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: viewMode === 'week' ? '2px solid #18181b' : '2px solid transparent',
              padding: '10px 4px',
              fontSize: '0.875rem',
              fontWeight: viewMode === 'week' ? 600 : 500,
              color: viewMode === 'week' ? 'var(--fl-text-primary)' : 'var(--fl-text-muted)',
              cursor: 'pointer',
            }}
          >
            Lịch tuần
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: viewMode === 'list' ? '2px solid #18181b' : '2px solid transparent',
              padding: '10px 4px',
              fontSize: '0.875rem',
              fontWeight: viewMode === 'list' ? 600 : 500,
              color: viewMode === 'list' ? 'var(--fl-text-primary)' : 'var(--fl-text-muted)',
              cursor: 'pointer',
            }}
          >
            Danh sách ca làm việc
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '0.75rem', color: 'var(--fl-text-muted)', paddingBottom: '8px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#e2e8f0', borderLeft: '3px solid #18181b' }} />
            Ca đã đăng ký
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#ffffff', border: '1px solid var(--fl-border)' }} />
            Có thể đăng ký
          </span>
        </div>
      </div>

      {/* Main Content */}
      {loading && !data ? (
        <LoadingState message="Đang tải lịch ca làm việc..." />
      ) : viewMode === 'week' ? (
        <Card style={{ padding: '0', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <div style={{ minWidth: '820px' }}>
              {/* Grid Header */}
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
                {DAYS.map((d) => (
                  <div
                    key={d}
                    style={{
                      padding: '12px 8px',
                      textAlign: 'center',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      borderLeft: '1px solid var(--fl-border)',
                    }}
                  >
                    {DAY_OF_WEEK_LABELS[d]}
                  </div>
                ))}
              </div>

              {/* Grid Body */}
              <div style={{ display: 'grid', gridTemplateColumns: '64px repeat(7, 1fr)', position: 'relative' }}>
                {/* Hour Column */}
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

                {/* 7 Day Columns */}
                {DAYS.map((day) => {
                  const dayShifts = activeShifts.filter((s) => s.dayOfWeek === day);
                  return (
                    <div
                      key={day}
                      style={{
                        position: 'relative',
                        borderLeft: '1px solid var(--fl-border)',
                        height: `${HOURS.length * HOUR_HEIGHT}px`,
                      }}
                    >
                      {HOURS.map((h) => (
                        <button
                          key={h}
                          type="button"
                          aria-label={`Thêm ca ${DAY_OF_WEEK_LABELS[day]} lúc ${String(h).padStart(2, '0')}:00`}
                          onClick={() => openQuickCreateAtCell(day, h)}
                          style={{
                            display: 'block',
                            width: '100%',
                            height: `${HOUR_HEIGHT}px`,
                            border: 'none',
                            borderBottom: '1px solid var(--fl-border)',
                            backgroundColor: 'transparent',
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        />
                      ))}

                      {dayShifts.map((shift) => {
                        const startH = timeToDecimalHour(shift.startTime);
                        const endH = timeToDecimalHour(shift.endTime);
                        const top = Math.max(0, (startH - 6) * HOUR_HEIGHT);
                        const height = Math.max(28, (endH - startH) * HOUR_HEIGHT - 4);
                        return (
                          <button
                            key={shift.scheduleId}
                            type="button"
                            onClick={() => openShiftDetail(shift)}
                            style={{
                              position: 'absolute',
                              top: `${top + 2}px`,
                              left: '4px',
                              right: '4px',
                              height: `${height}px`,
                              backgroundColor: '#f1f5f9',
                              border: '1px solid #cbd5e1',
                              borderLeft: '3px solid #18181b',
                              borderRadius: 'var(--fl-radius-sm)',
                              padding: '6px 8px',
                              textAlign: 'left',
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'center',
                              overflow: 'hidden',
                            }}
                          >
                            <div className="tabular-nums" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0f172a' }}>
                              {shift.startTime} – {shift.endTime}
                            </div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--fl-text-muted)' }}>
                              {shift.durationHours} giờ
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
        <Card title="Danh sách ca làm việc cố định">
          <DataTable
            columns={listColumns}
            rows={shifts}
            rowKey={(r) => r.scheduleId}
            emptyMessage="Bạn chưa đăng ký ca làm việc nào."
          />
        </Card>
      )}

      {/* Create Shift Modal */}
      <Modal open={createModalOpen} title="Thêm ca làm việc cố định" onClose={() => setCreateModalOpen(false)}>
        <form onSubmit={(e) => void handleCreateSubmit(e)} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {actionError && <ErrorState message={actionError} />}

          <FormField label="Thứ trong tuần *" htmlFor="shift-day">
            <select
              id="shift-day"
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(Number(e.target.value))}
              style={{ padding: '8px 10px', borderRadius: 'var(--fl-radius-md)', border: '1px solid var(--fl-border)' }}
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {DAY_OF_WEEK_LABELS[d]}
                </option>
              ))}
            </select>
          </FormField>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <FormField label="Giờ bắt đầu *" htmlFor="shift-start">
              <input
                id="shift-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                style={{ padding: '8px 10px', borderRadius: 'var(--fl-radius-md)', border: '1px solid var(--fl-border)' }}
              />
            </FormField>
            <FormField label="Giờ kết thúc *" htmlFor="shift-end">
              <input
                id="shift-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                style={{ padding: '8px 10px', borderRadius: 'var(--fl-radius-md)', border: '1px solid var(--fl-border)' }}
              />
            </FormField>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
            <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)} disabled={actionLoading}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" loading={actionLoading}>
              Lưu ca làm việc
            </Button>
          </div>
        </form>
      </Modal>

      {/* Shift Detail Drawer */}
      <Drawer
        open={Boolean(selectedShift)}
        title="Chi tiết ca làm việc"
        onClose={() => setSelectedShift(null)}
      >
        {selectedShift && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '0.875rem' }}>
            {actionError && <ErrorState message={actionError} />}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Mã ca</div>
                <div className="mono" style={{ fontWeight: 600 }}>{selectedShift.scheduleId}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Trạng thái</div>
                <Badge tone={selectedShift.status === 'Đang áp dụng' ? 'success' : 'neutral'}>
                  {selectedShift.status}
                </Badge>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Thứ trong tuần</div>
                <div style={{ fontWeight: 600 }}>{DAY_OF_WEEK_LABELS[selectedShift.dayOfWeek]}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Khung giờ hiện tại</div>
                <div className="tabular-nums" style={{ fontWeight: 600 }}>
                  {selectedShift.startTime} – {selectedShift.endTime} ({selectedShift.durationHours} giờ)
                </div>
              </div>
            </div>

            {/* Edit Shift Time Form */}
            <div style={{ borderTop: '1px solid var(--fl-border)', paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontWeight: 600 }}>Chỉnh sửa khung giờ ca</div>
              <FormField label="Thứ trong tuần" htmlFor="edit-shift-day">
                <select
                  id="edit-shift-day"
                  value={editDay}
                  onChange={(e) => setEditDay(Number(e.target.value))}
                  style={{ padding: '8px 10px', borderRadius: 'var(--fl-radius-md)', border: '1px solid var(--fl-border)' }}
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {DAY_OF_WEEK_LABELS[d]}
                    </option>
                  ))}
                </select>
              </FormField>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <FormField label="Giờ bắt đầu" htmlFor="edit-shift-start">
                  <input
                    id="edit-shift-start"
                    type="time"
                    value={editStart}
                    onChange={(e) => setEditStart(e.target.value)}
                    style={{ padding: '8px 10px', borderRadius: 'var(--fl-radius-md)', border: '1px solid var(--fl-border)' }}
                  />
                </FormField>
                <FormField label="Giờ kết thúc" htmlFor="edit-shift-end">
                  <input
                    id="edit-shift-end"
                    type="time"
                    value={editEnd}
                    onChange={(e) => setEditEnd(e.target.value)}
                    style={{ padding: '8px 10px', borderRadius: 'var(--fl-radius-md)', border: '1px solid var(--fl-border)' }}
                  />
                </FormField>
              </div>
              <Button
                variant="primary"
                loading={actionLoading}
                onClick={() => void updateShiftTime(selectedShift.scheduleId, editDay, editStart, editEnd)}
              >
                Lưu thay đổi giờ ca
              </Button>
            </div>

            <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid var(--fl-border)', paddingTop: '14px' }}>
              <Button
                variant="outline"
                loading={actionLoading}
                onClick={() =>
                  void toggleShiftStatus(
                    selectedShift.scheduleId,
                    selectedShift.status === 'Đang áp dụng' ? 'Ngừng áp dụng' : 'Đang áp dụng',
                  )
                }
                style={{ flex: 1 }}
              >
                {selectedShift.status === 'Đang áp dụng' ? 'Ngừng áp dụng' : 'Áp dụng lại'}
              </Button>
              <Button
                variant="danger"
                loading={actionLoading}
                onClick={() => void deleteShift(selectedShift.scheduleId)}
              >
                Xóa ca
              </Button>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}

export function TrainerSchedulePage() {
  return (
    <TrainerScheduleProvider>
      <TrainerScheduleContent />
    </TrainerScheduleProvider>
  );
}
