import '../../styles/cal-portal.css';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Hash,
  RefreshCw,
  ScanLine,
  Search,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import {
  Badge,
  Button,
  ErrorState,
  LoadingState,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import {
  checkinApi,
  type BranchOccupancyDto,
  type CheckinActionResultDto,
  type CheckoutActionResultDto,
} from '../../services/checkinApi';
import { ApiClientError } from '../../types/api.types';
import { decodeQrFromImageData, isSignedQrToken } from '../../utils/qrPayload';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[parts.length - 2][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function KioskCheckinPage() {
  const { user } = useAuth();
  const branchId = user?.branchId ?? 'CN01';

  const [maHoiVien, setMaHoiVien] = useState('');
  const [verifyLast4, setVerifyLast4] = useState('');
  const [cuaKiemSoat] = useState('Cổng chính');
  const [cameraStatus, setCameraStatus] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastDecodedRef = useRef<{ code: string; at: number } | null>(null);
  const [occupancy, setOccupancy] = useState<BranchOccupancyDto | null>(null);
  const [loadingOcc, setLoadingOcc] = useState(true);
  const [occError, setOccError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState<'checkin' | 'checkout' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [lastCheckin, setLastCheckin] = useState<CheckinActionResultDto | null>(null);
  const [lastCheckout, setLastCheckout] = useState<CheckoutActionResultDto | null>(null);

  const refreshOccupancy = useCallback(async () => {
    const res = await checkinApi.getOccupancy(branchId);
    setOccupancy(res.data);
  }, [branchId]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await checkinApi.getOccupancy(branchId);
        if (active) {
          setOccupancy(res.data);
          setOccError(null);
        }
      } catch (err) {
        if (active) {
          setOccError(
            err instanceof ApiClientError ? err.message : 'Không thể tải trạng thái chi nhánh',
          );
        }
      } finally {
        if (active) {
          setLoadingOcc(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [branchId]);

  // Auto-reset Kiosk screen back to waiting state after 8 seconds
  useEffect(() => {
    if (!lastCheckin && !lastCheckout && !actionError) return;
    const timer = window.setTimeout(() => {
      setLastCheckin(null);
      setLastCheckout(null);
      setActionError(null);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [lastCheckin, lastCheckout, actionError]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setScannerOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const deviceId = user?.userId ?? 'Kiosk-01';

  const submitCheckInCode = useCallback(
    async (rawCode: string) => {
      if (submitting) return;
      const trimmed = rawCode.trim();
      if (!trimmed) {
        setActionError('Vui lòng nhập hoặc quét mã hội viên.');
        return;
      }

      setSubmitting('checkin');
      setActionError(null);
      setLastCheckout(null);
      try {
        const res = await checkinApi.checkIn({
          ...(isSignedQrToken(trimmed)
            ? { qrToken: trimmed }
            : { maHoiVien: trimmed, ...(verifyLast4.trim() ? { verifyLast4: verifyLast4.trim() } : {}) }),
          branchId,
          cuaKiemSoat,
          thietBi: deviceId,
        });
        setLastCheckin(res.data);
        setMaHoiVien('');
        setVerifyLast4('');
        await refreshOccupancy().catch(() => undefined);
      } catch (err) {
        setLastCheckin(null);
        setActionError(err instanceof ApiClientError ? err.message : 'Check-in thất bại');
      } finally {
        setSubmitting(null);
      }
    },
    [branchId, cuaKiemSoat, deviceId, refreshOccupancy, submitting, verifyLast4],
  );

  useEffect(() => {
    if (!scannerOpen) return;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const timer = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
        return;
      }
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const parsedCode = decodeQrFromImageData(imageData);
      if (!parsedCode) {
        return;
      }

      const now = Date.now();
      if (
        lastDecodedRef.current &&
        lastDecodedRef.current.code === parsedCode &&
        now - lastDecodedRef.current.at < 4000
      ) {
        return;
      }
      lastDecodedRef.current = { code: parsedCode, at: now };
      setMaHoiVien(parsedCode);
      setCameraStatus(`Đã nhận diện mã QR: ${parsedCode}`);
      void submitCheckInCode(parsedCode);
    }, 250);

    return () => window.clearInterval(timer);
  }, [scannerOpen, submitCheckInCode]);

  async function handleRequestCamera() {
    if (scannerOpen) {
      stopCamera();
      setCameraStatus('Đã tắt camera quét QR.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatus('Trình duyệt không hỗ trợ camera. Vui lòng nhập mã hội viên thủ công.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setScannerOpen(true);
      setCameraStatus('Đang quét mã QR... Đưa mã hội viên vào khung camera.');
      window.setTimeout(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          void videoRef.current.play().catch(() => undefined);
        }
      }, 0);
    } catch {
      setScannerOpen(false);
      setCameraStatus('Không được cấp quyền camera hoặc không tìm thấy thiết bị. Vui lòng nhập mã thủ công.');
    }
  }

  async function handleCheckIn(e: FormEvent) {
    e.preventDefault();
    await submitCheckInCode(maHoiVien);
  }

  async function handleCheckOut() {
    if (submitting) return;
    const trimmed = maHoiVien.trim();
    if (!trimmed) {
      setActionError('Vui lòng nhập mã hội viên để check-out.');
      return;
    }

    setSubmitting('checkout');
    setActionError(null);
    setLastCheckin(null);
    try {
      const res = await checkinApi.checkOut({
        ...(isSignedQrToken(trimmed)
          ? { qrToken: trimmed }
          : { maHoiVien: trimmed, ...(verifyLast4.trim() ? { verifyLast4: verifyLast4.trim() } : {}) }),
        branchId,
      });
      setLastCheckout(res.data);
      setMaHoiVien('');
      setVerifyLast4('');
      await refreshOccupancy().catch(() => undefined);
    } catch (err) {
      setLastCheckout(null);
      setActionError(err instanceof ApiClientError ? err.message : 'Check-out thất bại');
    } finally {
      setSubmitting(null);
    }
  }

  function resetKioskState() {
    setLastCheckin(null);
    setLastCheckout(null);
    setActionError(null);
    setMaHoiVien('');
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
    <div className="cal-portal w-full max-w-6xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: QR Scanning Area & Manual Member Code Lookup */}
        <section
          aria-label="Quét mã QR hoặc tra cứu mã hội viên"
          className="lg:col-span-6 min-w-0 rounded-2xl border border-zinc-300 bg-[#FAFAFA] p-4 sm:p-8 cal-shadow-card flex flex-col justify-between gap-6"
        >
          <div className="flex flex-col gap-1.5">
            <h1 className="m-0 text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950">
              Check-in / Check-out
            </h1>
            <p className="m-0 text-sm sm:text-base text-zinc-600">
              Đưa mã QR hội viên vào vùng quét hoặc nhập mã hội viên để tra cứu.
            </p>
          </div>

          {/* Large QR Scanning Frame */}
          <div className="rounded-xl border border-zinc-200 bg-white p-6 sm:p-8 flex flex-col items-center justify-center text-center gap-4 flex-1">
            {scannerOpen ? (
              <div className="relative w-52 h-52 sm:w-60 sm:h-60 rounded-lg overflow-hidden border border-zinc-300 bg-zinc-950">
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  aria-label="Luồng camera quét mã QR"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={stopCamera}
                  aria-label="Đóng camera quét QR"
                  className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 text-zinc-950 flex items-center justify-center border border-zinc-300 hover:bg-white"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleRequestCamera()}
                aria-label="Kích hoạt camera quét mã QR"
                className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center bg-[#F3F4F6] rounded-lg border border-zinc-200 hover:border-zinc-400 transition-colors cursor-pointer"
              >
                {/* Corner Brackets */}
                <span className="absolute top-3 left-3 w-7 h-7 border-t-2 border-l-2 border-zinc-950 rounded-tl-sm" />
                <span className="absolute top-3 right-3 w-7 h-7 border-t-2 border-r-2 border-zinc-950 rounded-tr-sm" />
                <span className="absolute bottom-3 left-3 w-7 h-7 border-b-2 border-l-2 border-zinc-950 rounded-bl-sm" />
                <span className="absolute bottom-3 right-3 w-7 h-7 border-b-2 border-r-2 border-zinc-950 rounded-br-sm" />

                <div className="flex flex-col items-center gap-2 text-zinc-900">
                  <ScanLine className="w-12 h-12 sm:w-14 sm:h-14 text-zinc-950" aria-hidden="true" />
                  <span className="text-sm font-medium text-zinc-600">Sẵn sàng quét mã QR</span>
                </div>
              </button>
            )}

            <p className="m-0 text-xs sm:text-sm text-zinc-600 max-w-xs">
              Giữ mã QR cách đầu đọc khoảng 15–20 cm cho đến khi có tín hiệu xác nhận.
            </p>

            {cameraStatus && (
              <p className="m-0 text-xs text-zinc-500 max-w-xs">{cameraStatus}</p>
            )}
          </div>

          {/* Alternative Manual Member Code Input */}
          <form onSubmit={handleCheckIn} className="flex flex-col gap-2.5">
            <label htmlFor="kiosk-member-id" className="text-sm font-medium text-zinc-950">
              Hoặc nhập mã hội viên
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1 min-w-0 flex items-center">
                <Hash
                  size={16}
                  aria-hidden="true"
                  className="absolute left-3.5 text-zinc-500 pointer-events-none"
                />
                <input
                  id="kiosk-member-id"
                  aria-label="Mã hội viên"
                  type="text"
                  value={maHoiVien}
                  onChange={(e) => setMaHoiVien(e.target.value)}
                  placeholder="Ví dụ: HV0001"
                  autoComplete="off"
                  className="w-full min-w-0 h-12 sm:h-14 pl-10 pr-3 rounded-lg border border-zinc-300 bg-white text-zinc-950 font-mono text-sm sm:text-base placeholder:font-sans placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950"
                />
              </div>
              {!isSignedQrToken(maHoiVien) && (
                <input
                  id="kiosk-verify-last4"
                  aria-label="4 số cuối SĐT hoặc CCCD"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={verifyLast4}
                  onChange={(e) => setVerifyLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="4 số cuối SĐT/CCCD"
                  autoComplete="off"
                  className="w-full sm:w-44 h-12 sm:h-14 px-3 rounded-lg border border-zinc-300 bg-white text-zinc-950 font-mono text-sm placeholder:font-sans placeholder:text-zinc-400 focus:outline-none focus:border-zinc-950"
                />
              )}
              <Button
                type="submit"
                size="lg"
                loading={submitting === 'checkin'}
                disabled={submitting !== null}
                className="h-12 sm:h-14 px-5 rounded-lg cal-shadow-btn-primary shrink-0"
              >
                <Search size={16} aria-hidden="true" />
                Tra cứu hội viên
              </Button>
            </div>
          </form>
        </section>

        {/* Right Column: Waiting / Verified Member / Error States */}
        <section
          aria-label="Kết quả nhận diện hội viên"
          className="lg:col-span-6 rounded-2xl border border-zinc-300 bg-white p-5 sm:p-8 cal-shadow-card flex flex-col justify-between gap-6"
        >
          {/* Subtle Branch Occupancy Strip */}
          <div className="flex flex-wrap items-center justify-end gap-2">
            {occupancy && (
              <Badge tone={occTone}>
                Hiện diện: {occupancy.activeCount}/{occupancy.sucChua} ({occupancy.occupancyRate}%)
              </Badge>
            )}
            <button
              type="button"
              onClick={() => {
                setLoadingOcc(true);
                void refreshOccupancy()
                  .then(() => setOccError(null))
                  .catch((err) =>
                    setOccError(err instanceof ApiClientError ? err.message : 'Không thể làm mới'),
                  )
                  .finally(() => setLoadingOcc(false));
              }}
              aria-label="Làm mới"
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 transition-colors"
            >
              <RefreshCw size={14} aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 flex flex-col justify-center">
            {loadingOcc && !occupancy ? (
              <LoadingState message="Đang kiểm tra trạng thái chi nhánh..." />
            ) : occError && !occupancy ? (
              <ErrorState message={occError} />
            ) : actionError ? (
              /* Error State matching Stitch */
              <div className="flex flex-col items-center text-center gap-4 py-8">
                <div className="w-16 h-16 rounded-full bg-red-50 border border-red-300 flex items-center justify-center text-red-600">
                  <AlertCircle size={30} aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1.5 max-w-sm">
                  <h2 className="m-0 text-xl font-bold text-zinc-950">
                    Không thể thực hiện Check-in / Check-out
                  </h2>
                  <p role="alert" className="m-0 text-sm text-red-700">
                    {actionError}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {actionError.toLowerCase().includes('chưa check-out') ||
                  actionError.toLowerCase().includes('đang') ? (
                    <Button
                      type="button"
                      variant="primary"
                      loading={submitting === 'checkout'}
                      className="rounded-xl cal-shadow-btn-primary"
                      onClick={() => void handleCheckOut()}
                    >
                      Check-out ra về
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-xl border-zinc-300 cal-shadow-btn-outline"
                    onClick={resetKioskState}
                  >
                    Tra cứu mã khác
                  </Button>
                </div>
              </div>
            ) : lastCheckin ? (
              /* Verified Member Check-in State matching Stitch */
              <div className="flex flex-col gap-5 justify-between flex-1">
                <div className="rounded-xl border border-emerald-600 bg-emerald-50 p-4 flex items-start gap-3">
                  <CheckCircle2 size={20} className="text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-sm font-bold text-emerald-900">Check-in thành công</div>
                    <div className="text-xs text-emerald-800 mt-0.5">{lastCheckin.message}</div>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-3 pb-4 border-b border-zinc-200">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-full bg-zinc-100 border border-zinc-300 flex items-center justify-center text-lg font-bold text-zinc-950 shrink-0">
                      {getInitials(lastCheckin.member?.hoTen ?? lastCheckin.maHoiVien)}
                    </div>
                    <div>
                      <div className="text-xs font-medium text-zinc-500">Hội viên đã xác thực</div>
                      <h2 className="m-0 text-xl font-bold text-zinc-950">
                        {lastCheckin.member?.hoTen ?? lastCheckin.maHoiVien}
                      </h2>
                      <span className="mono text-xs text-zinc-600">{lastCheckin.maHoiVien}</span>
                    </div>
                  </div>
                  <Badge tone="neutral">
                    Hạng {lastCheckin.member?.tenHang ?? lastCheckin.member?.maHang ?? 'N/A'}
                  </Badge>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 m-0">
                  <div className="rounded-xl bg-zinc-100 border border-zinc-200 p-3.5">
                    <dt className="text-xs text-zinc-500">Mã lượt check-in</dt>
                    <dd className="m-0 mt-1 mono text-sm font-semibold text-zinc-950">
                      {lastCheckin.maCheckIn}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-zinc-100 border border-zinc-200 p-3.5">
                    <dt className="text-xs text-zinc-500">Trạng thái phiên tập</dt>
                    <dd className="m-0 mt-1 text-sm font-semibold text-emerald-700">Đang tập · Hợp lệ</dd>
                  </div>
                </dl>

                <div className="pt-2 flex flex-col items-center gap-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
                    <Button
                      type="button"
                      variant="primary"
                      loading={submitting === 'checkout'}
                      disabled={submitting !== null}
                      className="w-full rounded-xl cal-shadow-btn-primary"
                      onClick={() => {
                        setMaHoiVien(lastCheckin.maHoiVien);
                        void checkinApi
                          .checkOut({ maHoiVien: lastCheckin.maHoiVien, branchId })
                          .then((res) => {
                            setLastCheckout(res.data);
                            setLastCheckin(null);
                            setMaHoiVien('');
                            return refreshOccupancy().catch(() => undefined);
                          })
                          .catch((err) => {
                            setActionError(
                              err instanceof ApiClientError ? err.message : 'Check-out thất bại',
                            );
                          });
                      }}
                    >
                      Check-out ra về
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full rounded-xl border-zinc-300 cal-shadow-btn-outline"
                      onClick={resetKioskState}
                    >
                      Tra cứu mã khác
                    </Button>
                  </div>
                  <p className="m-0 text-xs text-zinc-500">
                    Thông tin sẽ tự động xóa sau 8 giây để bảo vệ quyền riêng tư.
                  </p>
                </div>
              </div>
            ) : lastCheckout ? (
              /* Check-out Success State */
              <div className="flex flex-col gap-5 justify-between flex-1">
                <div className="rounded-xl border border-emerald-600 bg-emerald-50 p-4 flex items-start gap-3">
                  <CheckCircle2 size={20} className="text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-sm font-bold text-emerald-900">Check-out thành công</div>
                    <div className="text-xs text-emerald-800 mt-0.5">{lastCheckout.message}</div>
                  </div>
                </div>

                <div className="rounded-xl bg-zinc-100 border border-zinc-200 p-4 flex flex-col gap-1.5">
                  <div className="text-xs text-zinc-500">Hội viên check-out</div>
                  <h2 className="m-0 text-xl font-bold text-zinc-950 mono">
                    {lastCheckout.maHoiVien}
                  </h2>
                  <div className="text-xs text-zinc-600">
                    Mã phiên: <span className="mono">{lastCheckout.maCheckIn}</span>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full rounded-xl border-zinc-300 cal-shadow-btn-outline"
                  onClick={resetKioskState}
                >
                  Tra cứu mã khác
                </Button>
              </div>
            ) : (
              /* Neutral Waiting Placeholder matching Stitch */
              <div className="flex flex-col items-center text-center gap-5 py-8">
                <div className="w-20 h-20 rounded-full bg-zinc-100 border border-zinc-300 flex items-center justify-center text-zinc-700">
                  <UserCheck size={34} aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-2 max-w-sm">
                  <h2 className="m-0 text-xl font-bold text-zinc-950">Đang chờ nhận diện hội viên</h2>
                  <p className="m-0 text-sm sm:text-base text-zinc-600">
                    Quét mã QR hoặc nhập mã hội viên ở bên trái để kiểm tra thông tin gói tập và thực hiện Check-in / Check-out.
                  </p>
                </div>
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-600">
                  <ShieldCheck size={15} className="shrink-0" aria-hidden="true" />
                  <span>Thông tin hội viên tự động xóa sau khi hoàn tất để bảo mật.</span>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
