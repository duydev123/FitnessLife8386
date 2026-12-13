import '../../styles/cal-portal.css';
import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Award,
  Calendar,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  MapPin,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import QRCode from 'qrcode';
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
  Select,
  TextInput,
  type TableColumn,
} from '../../components/ui';
import { memberPortalApi, type MemberOverviewDto, type MemberQrPassDto } from '../../services/memberPortalApi';
import { ApiClientError } from '../../types/api.types';
import {
  getMembershipProgress,
  getMembershipStatusBadge,
  isPtPackageType,
} from '../../utils/membershipStatus';

type OverviewTab = 'overview' | 'profile';

const CURRENT_YEAR = new Date().getFullYear();

function formatCurrency(v: number): string {
  return `${Math.round(v).toLocaleString('vi-VN')} ₫`;
}

function formatVnDate(iso: string | null): string {
  if (!iso) return '—';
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
  if (parts.length === 0) return 'HV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[parts.length - 2][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function maskCccd(cccd: string, revealed: boolean): string {
  if (!cccd) return '—';
  if (revealed || cccd.length < 6) return cccd;
  return `${cccd.slice(0, 4)} •••• ••${cccd.slice(-2)}`;
}

export function MemberOverviewPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<MemberOverviewDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<OverviewTab>('overview');
  const [cccdRevealed, setCccdRevealed] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [hoTen, setHoTen] = useState('');
  const [sdt, setSdt] = useState('');
  const [gioiTinh, setGioiTinh] = useState<'Nam' | 'Nữ'>('Nam');
  const [ngaySinh, setNgaySinh] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [qrOpen, setQrOpen] = useState(false);
  const [qrPass, setQrPass] = useState<MemberQrPassDto | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const [qrIneligible, setQrIneligible] = useState(false);
  const [qrRemainingSec, setQrRemainingSec] = useState(0);

  const loadQrPass = async () => {
    setQrLoading(true);
    setQrError(null);
    setQrIneligible(false);
    try {
      const res = await memberPortalApi.getQrPass();
      setQrPass(res.data);
      const url = await QRCode.toDataURL(res.data.qrToken, {
        width: 240,
        margin: 2,
        color: { dark: '#09090b', light: '#ffffff' },
      });
      setQrDataUrl(url);
      const expMs = new Date(res.data.expiresAt).getTime();
      setQrRemainingSec(Math.max(0, Math.floor((expMs - Date.now()) / 1000)));
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'NO_ELIGIBLE_MEMBERSHIP') {
        setQrIneligible(true);
        setQrPass(null);
        setQrDataUrl(null);
      } else {
        setQrError(err instanceof ApiClientError ? err.message : 'Không thể tạo mã QR check-in');
      }
    } finally {
      setQrLoading(false);
    }
  };

  useEffect(() => {
    if (!qrOpen || !qrPass) return;
    const timer = window.setInterval(() => {
      const expMs = new Date(qrPass.expiresAt).getTime();
      setQrRemainingSec(Math.max(0, Math.floor((expMs - Date.now()) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [qrOpen, qrPass]);

  const handleOpenQr = () => {
    setQrOpen(true);
    if (data?.qrEligibility?.mode === 'NONE') {
      setQrIneligible(true);
      setQrPass(null);
      setQrDataUrl(null);
      setQrError(null);
      return;
    }
    void loadQrPass();
  };

  const syncForm = (ov: MemberOverviewDto) => {
    setHoTen(ov.profile.hoTen);
    setSdt(ov.profile.sdt);
    setGioiTinh(ov.profile.gioiTinh);
    setNgaySinh(ov.profile.ngaySinh);
  };

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await memberPortalApi.getOverview();
        if (active) {
          setData(res.data);
          syncForm(res.data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Không thể tải tổng quan hội viên');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      const res = await memberPortalApi.updateProfile({ hoTen, sdt, gioiTinh, ngaySinh });
      setData(res.data);
      syncForm(res.data);
      setEditOpen(false);
    } catch (err) {
      setSaveError(err instanceof ApiClientError ? err.message : 'Không thể cập nhật hồ sơ');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState message="Đang tải tổng quan hội viên..." />;
  if (error || !data) {
    return (
      <ErrorState
        message={error ?? 'Không có dữ liệu hội viên'}
        onRetry={() => {
          setLoading(true);
          void memberPortalApi
            .getOverview()
            .then((res) => {
              setData(res.data);
              syncForm(res.data);
              setError(null);
            })
            .catch((err) =>
              setError(err instanceof ApiClientError ? err.message : 'Không thể tải dữ liệu'),
            )
            .finally(() => setLoading(false));
        }}
      />
    );
  }

  const checkinColumns: TableColumn<MemberOverviewDto['recentCheckins'][number]>[] = [
    {
      key: 'date',
      header: 'Ngày',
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
      render: (r) => <span className="tabular-nums font-mono text-[13px]">{formatTime(r.thoiGianRa)}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (r) =>
        r.thoiGianRa ? <Badge tone="success">Hoàn tất</Badge> : <Badge tone="warning">Đang tập</Badge>,
    },
  ];

  return (
    <div className="cal-portal flex flex-col gap-6 text-zinc-950">
      {/* Header */}
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="m-0 text-3xl font-bold tracking-tight text-zinc-950">
              Chào buổi sáng, {data.profile.hoTen}!
            </h1>
            <p className="mt-1 mb-0 text-base text-zinc-600">
              Theo dõi gói tập đang hiệu lực, lịch hẹn huấn luyện viên và lịch sử tập luyện của bạn.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl border-zinc-300 cal-shadow-btn-outline"
              onClick={handleOpenQr}
            >
              <QrCode size={14} aria-hidden="true" />
              {data.qrEligibility?.mode === 'CHECKOUT' ? 'Thẻ QR Check-out' : 'Thẻ QR Check-in'}
            </Button>
            <Button variant="outline" size="sm" className="rounded-xl border-zinc-300 cal-shadow-btn-outline" onClick={() => navigate('/member/plans')}>
              Khám phá gói tập
            </Button>
            <Button variant="primary" size="sm" className="rounded-xl cal-shadow-btn-primary" onClick={() => navigate('/member/pt-booking')}>
              <Calendar size={14} aria-hidden="true" />
              Đặt lịch PT
            </Button>
          </div>
        </div>

        {/* Stitch underline tabs */}
        <div
          role="tablist"
          aria-label="Chuyển đổi tổng quan và hồ sơ cá nhân"
          className="flex items-center gap-6 border-b border-[#E5E7EB]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'overview'}
            onClick={() => setActiveTab('overview')}
            className={`pb-2.5 border-b-2 text-[14px] leading-5 font-medium transition-colors ${
              activeTab === 'overview'
                ? 'border-[#242424] text-[#242424]'
                : 'border-transparent text-[#676B75] hover:text-[#242424]'
            }`}
          >
            Tổng quan
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'profile'}
            onClick={() => setActiveTab('profile')}
            className={`pb-2.5 border-b-2 text-[14px] leading-5 font-medium transition-colors ${
              activeTab === 'profile'
                ? 'border-[#242424] text-[#242424]'
                : 'border-transparent text-[#676B75] hover:text-[#242424]'
            }`}
          >
            Hồ sơ cá nhân
          </button>
        </div>
      </header>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card flex flex-col gap-2">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Hạng thành viên</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
              <Award size={17} aria-hidden="true" />
            </span>
          </div>
          <div className="text-3xl font-bold tracking-tight text-zinc-950">{data.profile.tenHang}</div>
          <p className="m-0 text-xs font-medium text-zinc-600">
            Cấp bậc hội viên (Chưa xếp hạng · Silver · Gold · Platinum) · Chiết khấu{' '}
            {(data.profile.tyLeChietKhau * 100).toFixed(0)}%
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card flex flex-col gap-2">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Tổng chi tiêu năm</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
              <Wallet size={17} aria-hidden="true" />
            </span>
          </div>
          <div className="tabular-nums text-3xl font-bold tracking-tight text-zinc-950">
            {formatCurrency(data.profile.tongChiTieuNam)}
          </div>
          <p className="m-0 text-xs font-medium text-zinc-600">
            {data.profile.nextTier
              ? `Tích lũy trong năm ${CURRENT_YEAR} · Cần thêm ${formatCurrency(data.profile.nextTier.remainingSpend)} lên ${data.profile.nextTier.tenHang}`
              : `Tích lũy trong năm ${CURRENT_YEAR} · Đã đạt hạng cao nhất`}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card flex flex-col gap-2">
          <div className="flex items-center justify-between text-[15px] font-semibold text-zinc-700">
            <span>Điểm tích lũy</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900">
              <Sparkles size={17} aria-hidden="true" />
            </span>
          </div>
          <div className="tabular-nums text-3xl font-bold tracking-tight text-zinc-950">
            {data.profile.diemTichLuy.toLocaleString('vi-VN')} điểm
          </div>
          <p className="m-0 text-xs font-medium text-zinc-600">Điểm thưởng hiện có</p>
        </div>
      </div>

      {/* Digital Member Card + QR Check-in */}
      <section
        aria-label="Thẻ hội viên điện tử"
        className="rounded-2xl border border-zinc-300 bg-white p-5 cal-shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="h-12 w-12 rounded-xl bg-zinc-950 text-white flex items-center justify-center shrink-0 font-bold text-base">
            {getInitials(data.profile.hoTen)}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base font-bold text-zinc-950 truncate">{data.profile.hoTen}</span>
              <Badge tone="neutral">{data.profile.tenHang}</Badge>
            </div>
            <p className="m-0 mt-0.5 text-xs text-zinc-600 font-mono">
              Mã thẻ: <strong className="text-zinc-950">{data.profile.maHoiVien}</strong> ·{' '}
              {(data.activePackagesTotal ?? data.activePackages.length)} gói đang hiệu lực
            </p>
          </div>
        </div>
        <Button
          variant="primary"
          size="sm"
          className="rounded-xl cal-shadow-btn-primary shrink-0"
          onClick={handleOpenQr}
        >
          <QrCode size={15} aria-hidden="true" />
          {data.qrEligibility?.mode === 'CHECKOUT' ? 'Tạo QR Check-out' : 'Hiển thị mã QR'}
        </Button>
      </section>

      {/* Packages + Upcoming PT Appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Gói tập của bạn (tối đa 3 gói đang hiệu lực, ưu tiên sắp hết hạn) */}
        <section className="lg:col-span-7 flex flex-col gap-3">
          {(() => {
            const totalActive = data.activePackagesTotal ?? data.activePackages.length;
            const visiblePackages = data.activePackages.slice(0, 3);
            const hasMorePackages = totalActive > visiblePackages.length;
            return (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="m-0 text-[16px] leading-6 font-semibold text-[#242424]">
                      Gói tập của bạn
                    </h2>
                    <Badge tone="neutral">{totalActive} đang hiệu lực</Badge>
                  </div>
                  {hasMorePackages && (
                    <button
                      type="button"
                      onClick={() => navigate('/member/memberships')}
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-[#242424] hover:underline"
                    >
                      Xem tất cả gói tập
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>

                {visiblePackages.length === 0 ? (
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-4">
                    <EmptyState
                      title="Chưa có gói tập nào"
                      description="Truy cập Cửa hàng để đăng ký gói tập phù hợp."
                    />
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {visiblePackages.map((pkg) => {
                      const { percent, daysLeft } = getMembershipProgress(
                        pkg.ngayBatDau,
                        pkg.ngayKetThuc,
                      );
                      const statusBadge = getMembershipStatusBadge(pkg.trangThai, daysLeft);
                      const isPt =
                        isPtPackageType(pkg.phanLoaiDichVu) && pkg.soBuoiPTConLai !== null;
                      const reservedPt = pkg.soBuoiPTDaDat ?? 0;
                      const bookablePt =
                        pkg.soBuoiPTCoTheDat ??
                        Math.max(0, (pkg.soBuoiPTConLai ?? 0) - reservedPt);

                      return (
                        <div
                          key={pkg.maDangKy}
                          className="rounded-2xl border border-zinc-300 bg-white p-5 cal-shadow-card flex flex-col gap-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="m-0 text-[15px] leading-5 font-semibold text-[#242424]">
                                  {pkg.tenGoi}
                                </h3>
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#F3F4F6] border border-[#E5E7EB] text-[11px] font-medium text-[#676B75]">
                                  {pkg.phanLoaiDichVu}
                                </span>
                              </div>
                              <p className="m-0 mt-1 text-[13px] leading-[18px] text-[#676B75]">
                                Bắt đầu:{' '}
                                <span className="tabular-nums">
                                  {formatVnDate(pkg.ngayBatDau)}
                                </span>{' '}
                                · Hết hạn:{' '}
                                <span className="tabular-nums">
                                  {formatVnDate(pkg.ngayKetThuc)}
                                </span>
                              </p>
                            </div>
                            <Badge tone={statusBadge.tone}>{statusBadge.label}</Badge>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-center justify-between text-[12px] leading-4 text-[#676B75]">
                              <span>Hiệu lực thời gian ({percent}%)</span>
                              <span className="font-medium text-[#242424] tabular-nums">
                                Còn {daysLeft} ngày
                              </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#242424] transition-all"
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                          </div>

                          {isPt && (
                            <div className="pt-2.5 border-t border-zinc-200 grid grid-cols-3 gap-2 text-xs">
                              <div className="rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-2">
                                <span className="text-zinc-500 block">Buổi còn lại</span>
                                <span className="font-semibold text-zinc-950 tabular-nums">
                                  {pkg.soBuoiPTConLai} buổi
                                </span>
                              </div>
                              <div className="rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-2">
                                <span className="text-zinc-500 block">Đã đặt</span>
                                <span className="font-semibold text-zinc-950 tabular-nums">
                                  {reservedPt} buổi
                                </span>
                              </div>
                              <div className="rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-2">
                                <span className="text-zinc-500 block">Có thể đặt</span>
                                <span className="font-semibold text-zinc-950 tabular-nums">
                                  {bookablePt} buổi
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            );
          })()}
        </section>

        {/* Right: Lịch hẹn PT sắp tới */}
        <section className="lg:col-span-5 flex flex-col gap-3">
          <h2 className="m-0 text-[16px] leading-6 font-semibold text-[#242424]">Lịch hẹn PT sắp tới</h2>
          {data.upcomingAppointments.length === 0 ? (
            <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-4 flex flex-col gap-3">
              <EmptyState title="Không có lịch hẹn PT sắp tới" />
              <Button variant="outline" className="w-full" onClick={() => navigate('/member/pt-booking')}>
                Xem lịch hẹn
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {data.upcomingAppointments.slice(0, 2).map((apt) => (
                <div
                  key={apt.maLichHen}
                  className="rounded-2xl border border-zinc-300 bg-white p-5 cal-shadow-card flex flex-col gap-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#F3F4F6] text-[#242424] flex items-center justify-center text-[13px] font-semibold shrink-0">
                        {getInitials(apt.tenHlv)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="m-0 text-[15px] leading-5 font-semibold text-[#242424] truncate">
                          {apt.tenHlv}
                        </h3>
                        <p className="m-0 text-[12px] leading-4 text-[#676B75]">
                          Huấn luyện viên cá nhân
                        </p>
                      </div>
                    </div>
                    <Badge tone="success">{apt.trangThai}</Badge>
                  </div>

                  <div className="flex flex-col gap-2 pt-3 border-t border-[#E5E7EB] text-[13px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[#676B75]">
                        <MapPin size={14} aria-hidden="true" />
                        Chi nhánh
                      </span>
                      <span className="font-medium text-[#242424] text-right">{apt.tenChiNhanh}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[#676B75]">
                        <Calendar size={14} aria-hidden="true" />
                        Ngày tập
                      </span>
                      <span className="font-medium text-[#242424] tabular-nums">
                        {formatVnDate(apt.ngayTap)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[#676B75]">
                        <Clock size={14} aria-hidden="true" />
                        Thời gian
                      </span>
                      <span className="font-medium text-[#242424] tabular-nums">
                        {apt.batDau} – {apt.ketThuc}
                      </span>
                    </div>
                  </div>

                  <Button variant="outline" className="w-full" onClick={() => navigate('/member/pt-booking')}>
                    Xem lịch hẹn
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Bottom: Lịch sử check-in gần đây */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="m-0 text-[16px] leading-6 font-semibold text-[#242424]">
            Lịch sử check-in gần đây
          </h2>
          <button
            type="button"
            onClick={() => navigate('/member/history')}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#242424] hover:underline"
          >
            <span>Xem tất cả</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>

        <DataTable
          columns={checkinColumns}
          rows={data.recentCheckins}
          rowKey={(r) => r.maCheckIn}
          emptyMessage="Chưa có lượt check-in nào."
        />
      </section>

      {/* Profile Tab Card (Stitch "Hồ sơ cá nhân" state) */}
      {activeTab === 'profile' && (
        <section className="rounded-2xl border border-zinc-300 bg-white p-5 cal-shadow-card flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-full bg-[#F3F4F6] text-[#242424] flex items-center justify-center text-[14px] font-semibold shrink-0">
                {getInitials(data.profile.hoTen)}
              </div>
              <div>
                <h2 className="m-0 text-[16px] leading-6 font-semibold text-[#242424]">
                  Thông tin hội viên
                </h2>
                <p className="m-0 mt-0.5 text-[13px] leading-[18px] text-[#676B75]">
                  Hạng thành viên, tổng chi tiêu năm và điểm tích lũy được hệ thống cập nhật tự động (chỉ đọc).
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Edit3 size={14} aria-hidden="true" />
              Chỉnh sửa thông tin
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-5 text-[14px]">
            <div className="flex flex-col gap-1">
              <span className="text-[12px] text-[#676B75]">Mã hội viên</span>
              <span className="font-mono font-medium text-[#242424]">{data.profile.maHoiVien}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[12px] text-[#676B75]">Họ và tên</span>
              <span className="font-medium text-[#242424]">{data.profile.hoTen}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[12px] text-[#676B75]">Ngày sinh</span>
              <span className="font-medium text-[#242424] tabular-nums">
                {formatVnDate(data.profile.ngaySinh)}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[12px] text-[#676B75]">Số điện thoại</span>
              <span className="font-mono font-medium text-[#242424]">{data.profile.sdt}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[12px] text-[#676B75]">CCCD</span>
              <div className="inline-flex items-center gap-2">
                <span className="font-mono font-medium text-[#242424]">
                  {maskCccd(data.profile.cccd, cccdRevealed)}
                </span>
                <button
                  type="button"
                  aria-label={cccdRevealed ? 'Ẩn số CCCD' : 'Hiện số CCCD'}
                  onClick={() => setCccdRevealed((prev) => !prev)}
                  className="p-0.5 text-[#676B75] hover:text-[#242424]"
                >
                  {cccdRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[12px] text-[#676B75]">Ngày đăng ký</span>
              <span className="font-medium text-[#242424] tabular-nums">
                {formatVnDate(data.profile.ngayDangKy)}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[12px] text-[#676B75]">Hạng thành viên (Chỉ đọc)</span>
              <div className="pt-0.5">
                <Badge tone="neutral">{data.profile.tenHang}</Badge>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[12px] text-[#676B75]">Tổng chi tiêu năm (Chỉ đọc)</span>
              <span className="font-semibold text-[#242424] tabular-nums">
                {formatCurrency(data.profile.tongChiTieuNam)}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[12px] text-[#676B75]">Điểm tích lũy (Chỉ đọc)</span>
              <span className="font-semibold text-[#242424] tabular-nums">
                {data.profile.diemTichLuy.toLocaleString('vi-VN')} điểm
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Edit Profile Modal */}
      <Modal open={editOpen} title="Chỉnh sửa thông tin cá nhân" onClose={() => setEditOpen(false)}>
        <form onSubmit={handleSaveProfile} className="grid gap-3.5">
          <FormField label="Họ và tên" htmlFor="profile-name">
            <TextInput id="profile-name" value={hoTen} onChange={(e) => setHoTen(e.target.value)} required />
          </FormField>
          <FormField label="Số điện thoại" htmlFor="profile-phone">
            <TextInput id="profile-phone" value={sdt} onChange={(e) => setSdt(e.target.value)} required />
          </FormField>
          <FormField label="Giới tính" htmlFor="profile-gender">
            <Select
              id="profile-gender"
              value={gioiTinh}
              onChange={(e) => setGioiTinh(e.target.value as 'Nam' | 'Nữ')}
            >
              <option value="Nam">Nam</option>
              <option value="Nữ">Nữ</option>
            </Select>
          </FormField>
          <FormField label="Ngày sinh" htmlFor="profile-dob">
            <TextInput
              id="profile-dob"
              type="date"
              value={ngaySinh}
              onChange={(e) => setNgaySinh(e.target.value)}
              required
            />
          </FormField>
          {saveError && (
            <p role="alert" className="m-0 text-[13px] text-[#E40014]">
              {saveError}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={qrOpen}
        title={
          qrPass?.action === 'CHECKOUT' || data.qrEligibility?.mode === 'CHECKOUT'
            ? 'Thẻ hội viên & Mã QR Check-out'
            : 'Thẻ hội viên & Mã QR Check-in'
        }
        onClose={() => setQrOpen(false)}
      >
        <div className="flex flex-col items-center text-center gap-4">
          <div className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 flex items-center justify-between gap-2 text-left">
            <div className="min-w-0">
              <div className="text-sm font-bold text-zinc-950 truncate">{data.profile.hoTen}</div>
              <div className="text-xs font-mono text-zinc-600">{data.profile.maHoiVien}</div>
            </div>
            <Badge tone="neutral">{data.profile.tenHang}</Badge>
          </div>

          {qrLoading ? (
            <LoadingState message="Đang tạo mã QR bảo mật..." />
          ) : qrIneligible || data.qrEligibility?.mode === 'NONE' ? (
            <div className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 p-5 flex flex-col items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-zinc-200/80 text-zinc-700 inline-flex items-center justify-center">
                <QrCode size={20} aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h4 className="m-0 text-sm font-bold text-zinc-950">Bạn chưa có gói tập hợp lệ</h4>
                <p className="m-0 text-xs text-zinc-600">
                  Đăng ký gói tập để sử dụng tính năng check-in tại phòng tập.
                </p>
              </div>
              <Button
                type="button"
                variant="primary"
                size="sm"
                className="rounded-xl cal-shadow-btn-primary"
                onClick={() => {
                  setQrOpen(false);
                  navigate('/member/plans');
                }}
              >
                Khám phá gói tập
              </Button>
            </div>
          ) : qrError ? (
            <ErrorState message={qrError} retryLabel="Thử lại" onRetry={() => void loadQrPass()} />
          ) : qrDataUrl ? (
            <div className="p-3 rounded-2xl border border-zinc-200 bg-white inline-flex flex-col items-center gap-2">
              {(qrPass?.action === 'CHECKOUT' || data.qrEligibility?.mode === 'CHECKOUT') && (
                <Badge tone="warning">Phiên đang tập — Quét để Check-out</Badge>
              )}
              <img
                src={qrDataUrl}
                alt={`Mã QR ${qrPass?.action === 'CHECKOUT' ? 'Check-out' : 'Check-in'} của ${data.profile.maHoiVien}`}
                className="w-56 h-56 object-contain"
              />
              <span className="text-xs font-mono text-zinc-600 tabular-nums">
                {qrRemainingSec > 0
                  ? `Hiệu lực còn ${String(Math.floor(qrRemainingSec / 60)).padStart(2, '0')}:${String(qrRemainingSec % 60).padStart(2, '0')}`
                  : 'Mã QR đã hết hạn — vui lòng làm mới'}
              </span>
            </div>
          ) : null}

          {!qrIneligible && data.qrEligibility?.mode !== 'NONE' && (
            <p className="m-0 text-xs text-zinc-600 flex items-center justify-center gap-1.5">
              <ShieldCheck size={14} className="shrink-0 text-emerald-700" aria-hidden="true" />
              <span>Mã QR có hiệu lực trong 5 phút. Vui lòng không chia sẻ mã này với người khác.</span>
            </p>
          )}

          <div className="w-full flex items-center justify-end gap-2">
            {!qrIneligible && data.qrEligibility?.mode !== 'NONE' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={qrLoading}
                onClick={() => void loadQrPass()}
              >
                <RefreshCw size={14} aria-hidden="true" />
                Làm mới mã QR
              </Button>
            )}
            <Button type="button" variant="primary" size="sm" onClick={() => setQrOpen(false)}>
              Đóng
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
