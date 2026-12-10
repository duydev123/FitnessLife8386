import '../../styles/cal-portal.css';
import { useEffect, useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  type TableColumn,
} from '../../components/ui';
import {
  memberPortalApi,
  type MemberHistoryPtDto,
  type MemberPtOptionsDto,
  type MemberPtSlotDto,
} from '../../services/memberPortalApi';
import { ApiClientError } from '../../types/api.types';

type PtTab = 'book' | 'my-appointments';

const TODAY_ISO = new Date().toISOString().slice(0, 10);

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function formatVnDate(iso: string): string {
  if (!iso) return '—';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[parts.length - 2][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MemberPtBookingPage() {
  const [activeTab, setActiveTab] = useState<PtTab>('book');
  const [options, setOptions] = useState<MemberPtOptionsDto | null>(null);
  const [appointments, setAppointments] = useState<MemberHistoryPtDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedPkg, setSelectedPkg] = useState('');
  const [selectedTrainer, setSelectedTrainer] = useState('');
  const [date, setDate] = useState(TODAY_ISO);
  const [calCursor, setCalCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const [slots, setSlots] = useState<MemberPtSlotDto[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<MemberPtSlotDto | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [detailApt, setDetailApt] = useState<MemberHistoryPtDto | null>(null);
  const [rescheduleMode, setRescheduleMode] = useState(false);
  const [rescheduleBranch, setRescheduleBranch] = useState('');
  const [rescheduleTrainer, setRescheduleTrainer] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState(TODAY_ISO);
  const [rescheduleSlots, setRescheduleSlots] = useState<MemberPtSlotDto[]>([]);
  const [rescheduleLoadingSlots, setRescheduleLoadingSlots] = useState(false);
  const [rescheduleSelectedSlot, setRescheduleSelectedSlot] = useState<MemberPtSlotDto | null>(null);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  async function reloadData() {
    const [optRes, histRes] = await Promise.all([
      memberPortalApi.getPtOptions(),
      memberPortalApi.getPtHistory(1, 20),
    ]);
    setOptions(optRes.data);
    setAppointments(histRes.data);
    if (!selectedBranch && optRes.data.branches[0]) {
      setSelectedBranch(optRes.data.branches[0].maChiNhanh);
    }
    if (!selectedPkg && optRes.data.packages[0]) {
      setSelectedPkg(optRes.data.packages[0].maDangKy);
    }
  }

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [optRes, histRes] = await Promise.all([
          memberPortalApi.getPtOptions(),
          memberPortalApi.getPtHistory(1, 20),
        ]);
        if (active) {
          setOptions(optRes.data);
          setAppointments(histRes.data);
          const firstBranch = optRes.data.branches[0]?.maChiNhanh ?? '';
          if (firstBranch) {
            setSelectedBranch(firstBranch);
            const firstTrainer = optRes.data.trainers.find((t) => t.maChiNhanh === firstBranch);
            if (firstTrainer) setSelectedTrainer(firstTrainer.maNhanVien);
          }
          if (optRes.data.packages[0]) setSelectedPkg(optRes.data.packages[0].maDangKy);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Không thể tải dữ liệu đặt lịch PT');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedBranch || !selectedTrainer || !date) {
      return;
    }
    let active = true;
    void (async () => {
      try {
        const res = await memberPortalApi.getPtSlots({
          branchId: selectedBranch,
          staffId: selectedTrainer,
          date,
        });
        if (active) {
          setSlots(res.data);
          setSelectedSlot(null);
        }
      } catch {
        if (active) setSlots([]);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedBranch, selectedTrainer, date]);

  useEffect(() => {
    if (!rescheduleMode || !rescheduleBranch || !rescheduleTrainer || !rescheduleDate) {
      return;
    }
    let active = true;
    void (async () => {
      try {
        const res = await memberPortalApi.getPtSlots({
          branchId: rescheduleBranch,
          staffId: rescheduleTrainer,
          date: rescheduleDate,
        });
        if (active) {
          setRescheduleSlots(res.data);
          setRescheduleSelectedSlot(null);
        }
      } catch {
        if (active) setRescheduleSlots([]);
      } finally {
        if (active) setRescheduleLoadingSlots(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [rescheduleMode, rescheduleBranch, rescheduleTrainer, rescheduleDate]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(calCursor.year, calCursor.month, 1);
    const daysInMonth = new Date(calCursor.year, calCursor.month + 1, 0).getDate();
    // Monday-first offset: Sun(0) -> 6, Mon(1) -> 0, ...
    const startOffset = (firstDay.getDay() + 6) % 7;
    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < startOffset; i += 1) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({ day: d, iso: toIsoDate(calCursor.year, calCursor.month, d) });
    }
    return cells;
  }, [calCursor]);

  async function handleBook() {
    if (!selectedPkg || !selectedBranch || !selectedTrainer || !selectedSlot) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await memberPortalApi.bookPt({
        maDangKy: selectedPkg,
        maChiNhanh: selectedBranch,
        maNhanVien: selectedTrainer,
        ngayTap: date,
        batDau: selectedSlot.batDau,
        ketThuc: selectedSlot.ketThuc,
      });
      setConfirmOpen(false);
      setFeedback({ tone: 'success', text: `Đặt lịch PT thành công (${res.data.maLichHen})` });
      await reloadData();
      setActiveTab('my-appointments');
    } catch (err) {
      setConfirmOpen(false);
      setFeedback({
        tone: 'danger',
        text: err instanceof ApiClientError ? err.message : 'Đặt lịch PT thất bại',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(maLichHen: string) {
    setSubmitting(true);
    setFeedback(null);
    try {
      await memberPortalApi.cancelPt(maLichHen);
      setDetailApt(null);
      setRescheduleMode(false);
      setFeedback({ tone: 'success', text: `Đã hủy lịch hẹn ${maLichHen}` });
      await reloadData();
    } catch (err) {
      setFeedback({
        tone: 'danger',
        text: err instanceof ApiClientError ? err.message : 'Không thể hủy lịch hẹn',
      });
    } finally {
      setSubmitting(false);
    }
  }

  function openDetailModal(apt: MemberHistoryPtDto) {
    setDetailApt(apt);
    setRescheduleMode(false);
    setRescheduleError(null);
    setRescheduleSelectedSlot(null);
  }

  function startReschedule(apt: MemberHistoryPtDto) {
    setRescheduleBranch(apt.maChiNhanh);
    setRescheduleTrainer(apt.maNhanVien);
    setRescheduleDate(apt.ngayTap >= TODAY_ISO ? apt.ngayTap : TODAY_ISO);
    setRescheduleSelectedSlot(null);
    setRescheduleError(null);
    setRescheduleLoadingSlots(true);
    setRescheduleMode(true);
  }

  async function handleReschedule() {
    if (!detailApt || !rescheduleBranch || !rescheduleTrainer || !rescheduleSelectedSlot) return;
    setSubmitting(true);
    setRescheduleError(null);
    setFeedback(null);
    try {
      await memberPortalApi.reschedulePt(detailApt.maLichHen, {
        maChiNhanh: rescheduleBranch,
        maNhanVien: rescheduleTrainer,
        ngayTap: rescheduleDate,
        batDau: rescheduleSelectedSlot.batDau,
        ketThuc: rescheduleSelectedSlot.ketThuc,
      });
      const updatedLabel = `${formatVnDate(rescheduleDate)} (${rescheduleSelectedSlot.batDau} – ${rescheduleSelectedSlot.ketThuc})`;
      const aptId = detailApt.maLichHen;
      setDetailApt(null);
      setRescheduleMode(false);
      setFeedback({ tone: 'success', text: `Đã đổi lịch hẹn ${aptId} sang ${updatedLabel}` });
      await reloadData();
    } catch (err) {
      setRescheduleError(
        err instanceof ApiClientError ? err.message : 'Không thể đổi lịch hẹn PT',
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingState message="Đang tải thông tin đặt lịch PT..." />;
  if (error || !options) return <ErrorState message={error ?? 'Không có dữ liệu đặt lịch PT'} />;

  const trainersForBranch = options.trainers.filter((t) => t.maChiNhanh === selectedBranch);
  const currentBranch = options.branches.find((b) => b.maChiNhanh === selectedBranch);
  const currentTrainer = options.trainers.find((t) => t.maNhanVien === selectedTrainer);
  const currentPkg = options.packages.find((p) => p.maDangKy === selectedPkg);

  const columns: TableColumn<MemberHistoryPtDto>[] = [
    { key: 'trainer', header: 'Huấn luyện viên', render: (r) => <strong>{r.tenHlv}</strong> },
    { key: 'branch', header: 'Chi nhánh', render: (r) => r.tenChiNhanh },
    {
      key: 'date',
      header: 'Ngày tập',
      render: (r) => <span className="tabular-nums">{formatVnDate(r.ngayTap)}</span>,
    },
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
      header: 'Trạng thái',
      render: (r) => (
        <Badge
          tone={
            r.trangThai === 'Đã đặt'
              ? 'success'
              : r.trangThai === 'Hủy'
                ? 'danger'
                : 'neutral'
          }
        >
          {r.trangThai === 'Đã đặt'
            ? 'Sắp tới'
            : r.trangThai === 'Đã hoàn thành'
              ? 'Hoàn thành'
              : 'Đã hủy'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (r) => (
        <Button size="sm" variant="outline" onClick={() => openDetailModal(r)}>
          Chi tiết
        </Button>
      ),
    },
  ];

  return (
    <div className="cal-portal flex flex-col gap-6 text-zinc-950">
      {/* Header & Stitch Tabs */}
      <header className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-3xl font-bold tracking-tight text-zinc-950">
            Đặt lịch PT
          </h1>
          <p className="mt-1 mb-0 text-base text-zinc-600">
            Lựa chọn huấn luyện viên và thời gian tập phù hợp với bạn.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Chế độ đặt lịch PT"
          className="flex items-center gap-6 border-b border-[#E5E7EB]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'book'}
            onClick={() => setActiveTab('book')}
            className={`pb-2.5 border-b-2 text-[14px] leading-5 font-medium transition-colors ${activeTab === 'book'
                ? 'border-[#242424] text-[#242424]'
                : 'border-transparent text-[#676B75] hover:text-[#242424]'
              }`}
          >
            Đặt lịch mới
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'my-appointments'}
            onClick={() => setActiveTab('my-appointments')}
            className={`pb-2.5 border-b-2 text-[14px] leading-5 font-medium transition-colors ${activeTab === 'my-appointments'
                ? 'border-[#242424] text-[#242424]'
                : 'border-transparent text-[#676B75] hover:text-[#242424]'
              }`}
          >
            Lịch hẹn của tôi
          </button>
        </div>
      </header>

      {feedback && (
        <div
          role="status"
          className={`p-3.5 rounded-lg border text-[14px] ${feedback.tone === 'success'
              ? 'border-[#15803D] bg-[#F0FDF4] text-[#166534]'
              : 'border-[#E40014] bg-[#FEF2F2] text-[#991B1B]'
            }`}
        >
          {feedback.text}
        </div>
      )}

      {activeTab === 'book' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 3 Steps */}
          <div className="lg:col-span-8 flex flex-col gap-5">
            {/* Step 1: Chọn chi nhánh */}
            <section className="rounded-2xl border border-zinc-300 bg-white p-5 cal-shadow-card flex flex-col gap-3.5">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#242424] text-[#FFFFFF] text-[12px] font-semibold flex items-center justify-center">
                  1
                </span>
                <h2 className="m-0 text-[15px] font-semibold text-[#242424]">Chọn chi nhánh</h2>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="pt-branch" className="text-[12px] font-medium text-[#676B75]">
                  Chi nhánh tập luyện
                </label>
                <select
                  id="pt-branch"
                  value={selectedBranch}
                  onChange={(e) => {
                    const nextBranch = e.target.value;
                    setSelectedBranch(nextBranch);
                    const nextTrainer = options.trainers.find((t) => t.maChiNhanh === nextBranch);
                    setSelectedTrainer(nextTrainer?.maNhanVien ?? '');
                    setSlots([]);
                  }}
                  className="w-full h-11 px-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[14px] text-[#242424] focus:outline-none focus:border-[#242424]"
                >
                  {options.branches.map((b) => (
                    <option key={b.maChiNhanh} value={b.maChiNhanh}>
                      {b.tenChiNhanh}
                    </option>
                  ))}
                </select>
              </div>

              {currentBranch && (
                <div className="rounded-lg bg-[#F3F4F6] px-3.5 py-2.5 flex items-center justify-between gap-3 text-[13px]">
                  <div className="flex items-center gap-2 text-[#242424] font-medium">
                    <MapPin size={15} className="text-[#676B75] shrink-0" aria-hidden="true" />
                    <span>{currentBranch.tenChiNhanh}</span>
                  </div>
                  <Badge
                    tone={
                      currentBranch.ptServiceStatus === 'Đang hoạt động' ? 'success' : 'danger'
                    }
                  >
                    {currentBranch.ptServiceStatus}
                  </Badge>
                </div>
              )}
            </section>

            {/* Step 2: Chọn huấn luyện viên */}
            <section className="rounded-2xl border border-zinc-300 bg-white p-5 cal-shadow-card flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#242424] text-[#FFFFFF] text-[12px] font-semibold flex items-center justify-center">
                    2
                  </span>
                  <h2 className="m-0 text-[15px] font-semibold text-[#242424]">
                    Chọn huấn luyện viên
                  </h2>
                </div>
                <span className="text-[12px] text-[#676B75]">
                  {trainersForBranch.length} huấn luyện viên
                </span>
              </div>

              {trainersForBranch.length === 0 ? (
                <EmptyState title="Chi nhánh chưa có huấn luyện viên khả dụng" />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {trainersForBranch.map((t) => {
                    const active = t.maNhanVien === selectedTrainer;
                    return (
                      <div
                        key={t.maNhanVien}
                        className={`rounded-xl border p-3.5 flex flex-col gap-3 transition-colors ${active
                            ? 'border-[#242424] bg-[#FFFFFF]'
                            : 'border-[#E5E7EB] bg-[#FFFFFF]'
                          }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-full bg-[#F3F4F6] text-[#242424] flex items-center justify-center text-[13px] font-semibold shrink-0">
                            {getInitials(t.hoTen)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[14px] font-semibold text-[#242424] truncate">
                              {t.hoTen}
                            </div>
                            <div className="text-[12px] text-[#676B75]">
                              Huấn luyện viên cá nhân
                            </div>
                          </div>
                        </div>

                        <Button
                          type="button"
                          size="sm"
                          variant={active ? 'primary' : 'outline'}
                          className="w-full"
                          onClick={() => setSelectedTrainer(t.maNhanVien)}
                        >
                          {active ? 'Đã chọn' : 'Chọn'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Step 3: Chọn ngày và giờ */}
            <section className="rounded-2xl border border-zinc-300 bg-white p-5 cal-shadow-card flex flex-col gap-4">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#242424] text-[#FFFFFF] text-[12px] font-semibold flex items-center justify-center">
                  3
                </span>
                <h2 className="m-0 text-[15px] font-semibold text-[#242424]">Chọn ngày và giờ</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
                {/* Calendar */}
                <div className="rounded-xl border border-[#E5E7EB] p-3.5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      aria-label="Tháng trước"
                      onClick={() =>
                        setCalCursor((prev) =>
                          prev.month === 0
                            ? { year: prev.year - 1, month: 11 }
                            : { year: prev.year, month: prev.month - 1 },
                        )
                      }
                      className="p-1.5 rounded hover:bg-[#F3F4F6] text-[#242424]"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <span className="text-[14px] font-semibold text-[#242424]">
                      Tháng {calCursor.month + 1}, {calCursor.year}
                    </span>
                    <button
                      type="button"
                      aria-label="Tháng sau"
                      onClick={() =>
                        setCalCursor((prev) =>
                          prev.month === 11
                            ? { year: prev.year + 1, month: 0 }
                            : { year: prev.year, month: prev.month + 1 },
                        )
                      }
                      className="p-1.5 rounded hover:bg-[#F3F4F6] text-[#242424]"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[#676B75]">
                    {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
                      <div key={d} className="py-1">
                        {d}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center">
                    {calendarCells.map((cell, idx) => {
                      if (!cell.day || !cell.iso) {
                        return <div key={`empty-${idx}`} className="h-8" />;
                      }
                      const isPast = cell.iso < TODAY_ISO;
                      const isSelected = cell.iso === date;
                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          disabled={isPast}
                          onClick={() => setDate(cell.iso!)}
                          className={`h-8 rounded-lg text-[13px] font-medium tabular-nums transition-colors ${isSelected
                              ? 'bg-[#242424] text-[#FFFFFF]'
                              : isPast
                                ? 'text-[#D1D5DB] bg-[#F9FAFB] cursor-not-allowed'
                                : 'text-[#242424] hover:bg-[#F3F4F6]'
                            }`}
                        >
                          {cell.day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Slots */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-semibold text-[#242424]">Khung giờ khả dụng</span>
                    <span className="tabular-nums text-[#676B75]">{formatVnDate(date)}</span>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-[#676B75]">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full border border-[#D1D5DB] bg-[#FFFFFF]" />
                      Còn trống
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#242424]" />
                      Đã chọn
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#E5E7EB]" />
                      Không khả dụng
                    </span>
                  </div>

                  {!selectedTrainer ? (
                    <EmptyState title="Vui lòng chọn huấn luyện viên" />
                  ) : slots.length === 0 ? (
                    <EmptyState title="Không có ca làm việc khả dụng trong ngày đã chọn" />
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {slots.map((s) => {
                        const active = selectedSlot?.batDau === s.batDau;
                        return (
                          <button
                            key={`${s.batDau}-${s.ketThuc}`}
                            type="button"
                            disabled={!s.available}
                            onClick={() => setSelectedSlot(s)}
                            className={`h-10 px-2.5 rounded-lg border text-[13px] font-mono tabular-nums transition-colors ${active
                                ? 'border-[#242424] bg-[#242424] text-[#FFFFFF] font-semibold'
                                : !s.available
                                  ? 'border-[#E5E7EB] bg-[#F3F4F6] text-[#9CA3AF] line-through cursor-not-allowed'
                                  : 'border-[#E5E7EB] bg-[#FFFFFF] text-[#242424] hover:border-[#242424]'
                              }`}
                          >
                            {s.batDau} – {s.ketThuc}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <p className="m-0 text-[11px] leading-4 text-[#676B75]">
                    Khung giờ hiển thị theo lịch làm việc của huấn luyện viên và các lịch hẹn hiện có.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* Right Sticky Summary: Step 4 Xác nhận lịch hẹn */}
          <aside className="lg:col-span-4 rounded-2xl border border-zinc-300 bg-white p-5 cal-shadow-card flex flex-col gap-4 lg:sticky lg:top-6">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#242424] text-[#FFFFFF] text-[12px] font-semibold flex items-center justify-center">
                4
              </span>
              <h2 className="m-0 text-[15px] font-semibold text-[#242424]">Xác nhận lịch hẹn</h2>
            </div>

            <div className="flex flex-col gap-3 text-[13px] pt-1 border-t border-[#E5E7EB]">
              <div>
                <div className="text-[12px] text-[#676B75]">Chi nhánh</div>
                <div className="font-semibold text-[#242424] mt-0.5">
                  {currentBranch?.tenChiNhanh ?? '—'}
                </div>
              </div>

              <div>
                <div className="text-[12px] text-[#676B75]">Huấn luyện viên</div>
                <div className="font-semibold text-[#242424] mt-0.5">
                  {currentTrainer?.hoTen ?? 'Chưa chọn'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[12px] text-[#676B75]">Ngày tập</div>
                  <div className="font-mono font-semibold text-[#242424] mt-0.5 tabular-nums">
                    {formatVnDate(date)}
                  </div>
                </div>
                <div>
                  <div className="text-[12px] text-[#676B75]">Thời gian</div>
                  <div className="font-mono font-semibold text-[#242424] mt-0.5 tabular-nums">
                    {selectedSlot ? `${selectedSlot.batDau} – ${selectedSlot.ketThuc}` : 'Chưa chọn'}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[12px] text-[#676B75] mb-1">Gói PT áp dụng</div>
                {options.packages.length === 0 ? (
                  <div className="rounded-lg bg-[#FEF2F2] text-[#991B1B] p-2.5 text-[12px]">
                    Bạn chưa có gói PT 1-1 còn buổi. Vui lòng mua tại Cửa hàng.
                  </div>
                ) : options.packages.length === 1 && currentPkg ? (
                  <div className="rounded-lg bg-[#F3F4F6] p-3">
                    <div className="font-semibold text-[#242424]">{currentPkg.tenGoi}</div>
                    <div className="text-[12px] text-[#676B75] mt-0.5">
                      Hiệu lực đến {formatVnDate(currentPkg.ngayKetThuc)} · Còn{' '}
                      {currentPkg.soBuoiPTConLai ?? 0} buổi
                    </div>
                  </div>
                ) : (
                  <select
                    id="pt-pkg"
                    aria-label="Gói PT áp dụng"
                    value={selectedPkg}
                    onChange={(e) => setSelectedPkg(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] text-[13px] font-medium text-[#242424]"
                  >
                    {options.packages.map((p) => (
                      <option key={p.maDangKy} value={p.maDangKy}>
                        {p.tenGoi} (Còn {p.soBuoiPTConLai ?? 0} buổi)
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <Button
              variant="primary"
              className="w-full h-11"
              disabled={!selectedSlot || !selectedPkg || !selectedTrainer}
              onClick={() => setConfirmOpen(true)}
            >
              Xác nhận đặt lịch
            </Button>
          </aside>
        </div>
      ) : (
        /* Tab 2: Lịch hẹn của tôi */
        <section className="rounded-2xl border border-zinc-300 bg-white p-5 cal-shadow-card flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="m-0 text-[16px] font-semibold text-[#242424]">
                Danh sách lịch hẹn PT
              </h2>
              <p className="m-0 mt-0.5 text-[13px] text-[#676B75]">
                Theo dõi các buổi tập đã đặt và trạng thái xác nhận.
              </p>
            </div>
            <Badge tone="neutral">{appointments.length} lịch hẹn</Badge>
          </div>

          <DataTable
            columns={columns}
            rows={appointments}
            rowKey={(r) => r.maLichHen}
            emptyMessage="Chưa có lịch hẹn PT nào."
          />
        </section>
      )}

      {/* Confirmation Modal (Stitch "Xác nhận đặt lịch tập PT") */}
      <Modal
        open={confirmOpen}
        title="Xác nhận đặt lịch tập PT"
        onClose={() => setConfirmOpen(false)}
      >
        <div className="flex flex-col gap-4">
          <p className="m-0 -mt-2 text-[13px] text-[#676B75]">
            Vui lòng kiểm tra thông tin lịch hẹn trước khi gửi yêu cầu.
          </p>

          <div className="rounded-lg bg-[#F3F4F6] p-3.5 flex flex-col gap-2 text-[13px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#676B75]">Chi nhánh</span>
              <span className="font-semibold text-[#242424]">
                {currentBranch?.tenChiNhanh ?? '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#676B75]">Huấn luyện viên</span>
              <span className="font-semibold text-[#242424]">
                {currentTrainer?.hoTen ?? '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#676B75]">Ngày tập</span>
              <span className="font-mono font-semibold text-[#242424] tabular-nums">
                {formatVnDate(date)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#676B75]">Thời gian</span>
              <span className="font-mono font-semibold text-[#242424] tabular-nums">
                {selectedSlot ? `${selectedSlot.batDau} – ${selectedSlot.ketThuc}` : '—'}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2.5">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Quay lại
            </Button>
            <Button variant="primary" loading={submitting} onClick={() => void handleBook()}>
              Gửi yêu cầu đặt lịch
            </Button>
          </div>
        </div>
      </Modal>

      {/* Appointment Detail & Reschedule Modal */}
      <Modal
        open={detailApt !== null}
        title={rescheduleMode ? 'Đổi lịch hẹn PT' : 'Chi tiết lịch hẹn PT'}
        onClose={() => {
          setDetailApt(null);
          setRescheduleMode(false);
        }}
      >
        {detailApt && !rescheduleMode && (
          <div className="flex flex-col gap-4">
            <div className="rounded-lg bg-[#F3F4F6] p-3.5 flex flex-col gap-2 text-[13px]">
              <div className="flex items-center justify-between">
                <span className="text-[#676B75]">Mã lịch hẹn</span>
                <span className="font-mono font-semibold text-[#242424]">{detailApt.maLichHen}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#676B75]">Huấn luyện viên</span>
                <span className="font-semibold text-[#242424]">{detailApt.tenHlv}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#676B75] inline-flex items-center gap-1">
                  <MapPin size={13} /> Chi nhánh
                </span>
                <span className="font-medium text-[#242424]">{detailApt.tenChiNhanh}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#676B75] inline-flex items-center gap-1">
                  <CalendarIcon size={13} /> Ngày tập
                </span>
                <span className="font-mono font-medium text-[#242424]">
                  {formatVnDate(detailApt.ngayTap)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#676B75] inline-flex items-center gap-1">
                  <Clock size={13} /> Thời gian
                </span>
                <span className="font-mono font-medium text-[#242424]">
                  {detailApt.batDau} – {detailApt.ketThuc}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2.5">
              <Button
                variant="outline"
                onClick={() => {
                  setDetailApt(null);
                  setRescheduleMode(false);
                }}
              >
                Đóng
              </Button>
              {detailApt.trangThai === 'Đã đặt' && (
                <>
                  <Button
                    variant="outline"
                    disabled={submitting}
                    onClick={() => startReschedule(detailApt)}
                  >
                    Đổi lịch
                  </Button>
                  <Button
                    variant="danger"
                    loading={submitting}
                    onClick={() => void handleCancel(detailApt.maLichHen)}
                  >
                    Hủy lịch hẹn
                  </Button>
                </>
              )}
            </div>
          </div>
        )}

        {detailApt && rescheduleMode && (
          <div className="flex flex-col gap-4">
            <div className="rounded-lg bg-[#F3F4F6] px-3.5 py-2.5 text-[12px] text-[#676B75] flex items-center justify-between">
              <span>Lịch hiện tại</span>
              <span className="font-mono font-medium text-[#242424]">
                {formatVnDate(detailApt.ngayTap)} · {detailApt.batDau} – {detailApt.ketThuc}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reschedule-branch" className="text-[12px] font-medium text-[#676B75]">
                  Chi nhánh
                </label>
                <select
                  id="reschedule-branch"
                  value={rescheduleBranch}
                  onChange={(e) => {
                    const nextBranch = e.target.value;
                    setRescheduleLoadingSlots(true);
                    setRescheduleBranch(nextBranch);
                    const nextTrainers = options.trainers.filter((t) => t.maChiNhanh === nextBranch);
                    if (!nextTrainers.some((t) => t.maNhanVien === rescheduleTrainer)) {
                      setRescheduleTrainer(nextTrainers[0]?.maNhanVien ?? '');
                    }
                  }}
                  className="h-10 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-[13px] font-medium text-[#242424]"
                >
                  {options.branches.map((b) => (
                    <option key={b.maChiNhanh} value={b.maChiNhanh}>
                      {b.tenChiNhanh}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="reschedule-trainer" className="text-[12px] font-medium text-[#676B75]">
                  Huấn luyện viên
                </label>
                <select
                  id="reschedule-trainer"
                  value={rescheduleTrainer}
                  onChange={(e) => {
                    setRescheduleLoadingSlots(true);
                    setRescheduleTrainer(e.target.value);
                  }}
                  className="h-10 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-[13px] font-medium text-[#242424]"
                >
                  {options.trainers
                    .filter((t) => t.maChiNhanh === rescheduleBranch)
                    .map((t) => (
                      <option key={t.maNhanVien} value={t.maNhanVien}>
                        {t.hoTen}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="reschedule-date" className="text-[12px] font-medium text-[#676B75]">
                Ngày tập mới
              </label>
              <input
                id="reschedule-date"
                type="date"
                min={TODAY_ISO}
                value={rescheduleDate}
                onChange={(e) => {
                  setRescheduleLoadingSlots(true);
                  setRescheduleDate(e.target.value);
                }}
                className="h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-[13px] font-mono text-[#242424]"
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="text-[12px] font-medium text-[#676B75]">
                Khung giờ khả dụng ({formatVnDate(rescheduleDate)})
              </div>
              {rescheduleLoadingSlots ? (
                <div className="text-[13px] text-[#676B75] py-3">Đang kiểm tra khung giờ...</div>
              ) : rescheduleSlots.length === 0 ? (
                <div className="rounded-lg bg-[#F3F4F6] p-3 text-[13px] text-[#676B75]">
                  Không có khung giờ làm việc cho huấn luyện viên vào ngày này.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                  {rescheduleSlots.map((slot) => {
                    const isSelected =
                      rescheduleSelectedSlot?.batDau === slot.batDau &&
                      rescheduleSelectedSlot?.ketThuc === slot.ketThuc;
                    return (
                      <button
                        key={`${slot.batDau}-${slot.ketThuc}`}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setRescheduleSelectedSlot(slot)}
                        className={`px-2.5 py-2 rounded-lg border text-[12px] font-mono font-medium transition-colors tabular-nums ${!slot.available
                            ? 'border-[#E5E7EB] bg-[#F3F4F6] text-[#9CA3AF] line-through cursor-not-allowed'
                            : isSelected
                              ? 'border-[#242424] bg-[#242424] text-white'
                              : 'border-[#E5E7EB] bg-white text-[#242424] hover:border-[#242424]'
                          }`}
                      >
                        {slot.batDau} – {slot.ketThuc}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {rescheduleError && (
              <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-[13px] text-[#991B1B]">
                {rescheduleError}
              </div>
            )}

            <div className="flex justify-end gap-2.5">
              <Button
                variant="outline"
                disabled={submitting}
                onClick={() => {
                  setRescheduleMode(false);
                  setRescheduleError(null);
                }}
              >
                Quay lại
              </Button>
              <Button
                variant="primary"
                loading={submitting}
                disabled={!rescheduleSelectedSlot || !rescheduleBranch || !rescheduleTrainer}
                onClick={() => void handleReschedule()}
              >
                Lưu thay đổi
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
