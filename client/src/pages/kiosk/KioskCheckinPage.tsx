import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Hash, RefreshCw, ScanLine, ShieldCheck, UserCheck } from 'lucide-react';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  FormField,
  LoadingState,
  TextInput,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import {
  checkinApi,
  type BranchOccupancyDto,
  type CheckinActionResultDto,
  type CheckoutActionResultDto,
} from '../../services/checkinApi';
import { ApiClientError } from '../../types/api.types';

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

export function KioskCheckinPage() {
  const { user } = useAuth();
  const branchId = user?.branchId ?? 'CN01';

  const [maHoiVien, setMaHoiVien] = useState('');
  const [cuaKiemSoat, setCuaKiemSoat] = useState('Cổng chính');
  const [occupancy, setOccupancy] = useState<BranchOccupancyDto | null>(null);
  const [loadingOcc, setLoadingOcc] = useState(true);
  const [occError, setOccError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState<'checkin' | 'checkout' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [lastCheckin, setLastCheckin] = useState<CheckinActionResultDto | null>(null);
  const [lastCheckout, setLastCheckout] = useState<CheckoutActionResultDto | null>(null);

  const loadOccupancy = useCallback(async () => {
    setLoadingOcc(true);
    setOccError(null);
    try {
      const res = await checkinApi.getOccupancy(branchId);
      setOccupancy(res.data);
    } catch (err) {
      setOccError(err instanceof ApiClientError ? err.message : 'Không thể tải trạng thái chi nhánh');
    } finally {
      setLoadingOcc(false);
    }
  }, [branchId]);

  useEffect(() => {
    void loadOccupancy();
  }, [loadOccupancy]);

  async function handleCheckIn(e: FormEvent) {
    e.preventDefault();
    const trimmed = maHoiVien.trim();
    if (!trimmed) {
      setActionError('Vui lòng nhập hoặc quét mã hội viên.');
      return;
    }

    setSubmitting('checkin');
    setActionError(null);
    setLastCheckout(null);
    try {
      const res = await checkinApi.checkIn({
        maHoiVien: trimmed,
        branchId,
        cuaKiemSoat,
        thietBi: 'Kiosk-01',
      });
      setLastCheckin(res.data);
      setMaHoiVien('');
      await loadOccupancy();
    } catch (err) {
      setLastCheckin(null);
      setActionError(err instanceof ApiClientError ? err.message : 'Check-in thất bại');
    } finally {
      setSubmitting(null);
    }
  }

  async function handleCheckOut() {
    const trimmed = maHoiVien.trim();
    if (!trimmed) {
      setActionError('Vui lòng nhập mã hội viên để check-out.');
      return;
    }

    setSubmitting('checkout');
    setActionError(null);
    setLastCheckin(null);
    try {
      const res = await checkinApi.checkOut({ maHoiVien: trimmed, branchId });
      setLastCheckout(res.data);
      setMaHoiVien('');
      await loadOccupancy();
    } catch (err) {
      setLastCheckout(null);
      setActionError(err instanceof ApiClientError ? err.message : 'Check-out thất bại');
    } finally {
      setSubmitting(null);
    }
  }

  const occTone =
    !occupancy
      ? 'neutral'
      : occupancy.occupancyRate >= 90
        ? 'danger'
        : occupancy.occupancyRate >= 70
          ? 'warning'
          : 'success';

  return (
    <div style={{ width: '100%', maxWidth: '1152px', display: 'grid', gap: '24px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '24px',
          alignItems: 'stretch',
        }}
      >
        {/* Left Column: QR Frame + Manual Lookup (Stitch #FAFAFA surface) */}
        <section
          aria-label="Quét mã QR hoặc tra cứu mã hội viên"
          style={{
            backgroundColor: 'var(--fl-sidebar-surface)',
            border: '1px solid var(--fl-border)',
            borderRadius: 'var(--fl-radius-lg)',
            padding: '32px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '24px',
          }}
        >
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: '24px',
                lineHeight: '32px',
                letterSpacing: '-0.5px',
                fontWeight: 600,
              }}
            >
              Check-in / Check-out
            </h1>
            <p style={{ margin: '6px 0 0', fontSize: '15px', lineHeight: '22px', color: 'var(--fl-text-muted)' }}>
              Đưa mã QR hội viên vào vùng quét hoặc nhập mã hội viên để tra cứu.
            </p>
          </div>

          <div
            style={{
              backgroundColor: 'var(--fl-bg-surface)',
              border: '1px solid var(--fl-border)',
              borderRadius: 'var(--fl-radius-lg)',
              padding: '28px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              gap: '16px',
            }}
          >
            <div
              style={{
                position: 'relative',
                width: '200px',
                height: '200px',
                backgroundColor: 'var(--fl-bg-subtle)',
                border: '1px solid var(--fl-border)',
                borderRadius: 'var(--fl-radius-md)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
              }}
            >
              <span style={{ position: 'absolute', top: 10, left: 10, width: 24, height: 24, borderTop: '2px solid var(--fl-primary)', borderLeft: '2px solid var(--fl-primary)' }} />
              <span style={{ position: 'absolute', top: 10, right: 10, width: 24, height: 24, borderTop: '2px solid var(--fl-primary)', borderRight: '2px solid var(--fl-primary)' }} />
              <span style={{ position: 'absolute', bottom: 10, left: 10, width: 24, height: 24, borderBottom: '2px solid var(--fl-primary)', borderLeft: '2px solid var(--fl-primary)' }} />
              <span style={{ position: 'absolute', bottom: 10, right: 10, width: 24, height: 24, borderBottom: '2px solid var(--fl-primary)', borderRight: '2px solid var(--fl-primary)' }} />
              <ScanLine size={52} color="var(--fl-primary)" aria-hidden="true" />
              <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--fl-text-muted)' }}>
                Sẵn sàng quét mã QR
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--fl-text-muted)' }}>
              Giữ mã QR cách đầu đọc khoảng 15–20 cm cho đến khi có tín hiệu xác nhận.
            </p>
          </div>

          <form onSubmit={handleCheckIn} style={{ display: 'grid', gap: '12px' }}>
            <FormField label="Mã hội viên" htmlFor="kiosk-member-id">
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Hash
                  size={18}
                  color="var(--fl-text-muted)"
                  aria-hidden="true"
                  style={{ position: 'absolute', left: '14px', pointerEvents: 'none' }}
                />
                <TextInput
                  id="kiosk-member-id"
                  className="mono"
                  value={maHoiVien}
                  onChange={(e) => setMaHoiVien(e.target.value)}
                  placeholder="Ví dụ: HV00001"
                  autoFocus
                  style={{ height: '52px', paddingLeft: '42px', fontSize: '15px' }}
                />
              </div>
            </FormField>

            <FormField label="Cổng kiểm soát" htmlFor="kiosk-gate">
              <TextInput
                id="kiosk-gate"
                value={cuaKiemSoat}
                onChange={(e) => setCuaKiemSoat(e.target.value)}
              />
            </FormField>

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '4px' }}>
              <Button type="submit" size="lg" loading={submitting === 'checkin'} style={{ flex: 1 }}>
                Check-in vào phòng
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                loading={submitting === 'checkout'}
                onClick={handleCheckOut}
                style={{ flex: 1 }}
              >
                Check-out ra về
              </Button>
            </div>
          </form>
        </section>

        {/* Right Column: Recognition Result + Live Active Feed */}
        <section
          aria-label="Kết quả nhận diện hội viên"
          style={{
            backgroundColor: 'var(--fl-bg-surface)',
            border: '1px solid var(--fl-border)',
            borderRadius: 'var(--fl-radius-lg)',
            padding: '32px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '24px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--fl-text-primary)' }}>
              {occupancy ? `${occupancy.tenChiNhanh} (${occupancy.maChiNhanh})` : `Chi nhánh ${branchId}`}
            </span>
            {occupancy && (
              <Badge tone={occTone}>
                Hiện diện: {occupancy.activeCount}/{occupancy.sucChua} ({occupancy.occupancyRate}%)
              </Badge>
            )}
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            {actionError && <ErrorState message={actionError} />}

            {!actionError && lastCheckin && (
              <div
                style={{
                  border: '1px solid var(--fl-border)',
                  borderRadius: 'var(--fl-radius-md)',
                  padding: '20px',
                  display: 'grid',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Badge tone="success">{lastCheckin.code}</Badge>
                  <span className="mono" style={{ fontSize: '12px', color: 'var(--fl-text-muted)' }}>
                    {lastCheckin.maCheckIn}
                  </span>
                </div>
                <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 600 }}>
                  {lastCheckin.member?.hoTen ?? lastCheckin.maHoiVien}
                </h2>
                <p style={{ margin: 0, fontSize: '14px', color: 'var(--fl-text-secondary)' }}>
                  Mã hội viên: <span className="mono">{lastCheckin.maHoiVien}</span> · Hạng:{' '}
                  <strong>{lastCheckin.member?.tenHang ?? lastCheckin.member?.maHang ?? 'N/A'}</strong>
                </p>
                <p style={{ margin: 0, fontSize: '14px', fontWeight: 500, color: 'var(--fl-success)' }}>
                  {lastCheckin.message}
                </p>
              </div>
            )}

            {!actionError && lastCheckout && (
              <div
                style={{
                  border: '1px solid var(--fl-border)',
                  borderRadius: 'var(--fl-radius-md)',
                  padding: '20px',
                  display: 'grid',
                  gap: '10px',
                }}
              >
                <Badge tone="neutral">{lastCheckout.code}</Badge>
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>
                  Hội viên <span className="mono">{lastCheckout.maHoiVien}</span> đã check-out
                </h2>
                <p style={{ margin: 0, fontSize: '14px', color: 'var(--fl-text-secondary)' }}>
                  Mã phiên: <span className="mono">{lastCheckout.maCheckIn}</span> · {lastCheckout.message}
                </p>
              </div>
            )}

            {!actionError && !lastCheckin && !lastCheckout && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '16px', padding: '24px 0' }}>
                <div
                  style={{
                    width: '72px',
                    height: '72px',
                    borderRadius: 'var(--fl-radius-full)',
                    backgroundColor: 'var(--fl-bg-subtle)',
                    border: '1px solid var(--fl-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--fl-text-secondary)',
                  }}
                >
                  <UserCheck size={32} aria-hidden="true" />
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '20px', lineHeight: '28px', fontWeight: 600 }}>
                    Đang chờ nhận diện hội viên
                  </h2>
                  <p style={{ margin: '8px auto 0', maxWidth: '380px', fontSize: '14px', color: 'var(--fl-text-muted)' }}>
                    Quét mã QR hoặc nhập mã hội viên ở bên trái để kiểm tra thông tin gói tập và thực hiện Check-in / Check-out.
                  </p>
                </div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 14px',
                    borderRadius: 'var(--fl-radius-md)',
                    backgroundColor: 'var(--fl-bg-subtle)',
                    border: '1px solid var(--fl-border)',
                    fontSize: '12px',
                    color: 'var(--fl-text-muted)',
                  }}
                >
                  <ShieldCheck size={14} aria-hidden="true" />
                  <span>Thông tin hội viên tự động ẩn sau khi hoàn tất để bảo mật.</span>
                </div>
              </div>
            )}
          </div>

          <div style={{ borderTop: '1px solid var(--fl-border)', paddingTop: '16px', display: 'grid', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '14px', fontWeight: 600 }}>Hội viên đang tập (CHECK_IN_ACTIVE)</span>
              <Button variant="outline" size="sm" onClick={() => void loadOccupancy()}>
                <RefreshCw size={13} aria-hidden="true" />
                Làm mới
              </Button>
            </div>

            {loadingOcc ? (
              <LoadingState message="Đang tải danh sách đang tập..." />
            ) : occError ? (
              <ErrorState message={occError} onRetry={() => void loadOccupancy()} />
            ) : !occupancy || occupancy.activeSessions.length === 0 ? (
              <EmptyState title="Chưa có hội viên nào đang check-in" />
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '8px' }}>
                {occupancy.activeSessions.slice(0, 6).map((s) => (
                  <div
                    key={s.maCheckIn}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--fl-radius-md)',
                      border: '1px solid var(--fl-border)',
                      backgroundColor: 'var(--fl-sidebar-surface)',
                      display: 'grid',
                      gap: '4px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <strong style={{ fontSize: '13px' }}>{s.hoTen}</strong>
                      <Badge tone="neutral">{s.maHang}</Badge>
                    </div>
                    <span className="mono tabular-nums" style={{ fontSize: '12px', color: 'var(--fl-text-muted)' }}>
                      {s.maHoiVien} · {formatTime(s.thoiGianVao)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
