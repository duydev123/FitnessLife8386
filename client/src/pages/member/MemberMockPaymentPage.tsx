import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Dumbbell,
  Package,
  QrCode,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import {
  type MemberInvoiceDetailDto,
  memberPortalApi,
} from '../../services/memberPortalApi';
import { memberCartStorage } from '../../services/memberCartStorage';
import { formatVnd } from '../../utils/formatters';

export function MemberMockPaymentPage() {
  const { maHoaDon = '' } = useParams<{ maHoaDon: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [invoice, setInvoice] = useState<MemberInvoiceDetailDto | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<'VNPay' | 'Thẻ'>('VNPay');
  const [loading, setLoading] = useState(Boolean(maHoaDon));
  const [switchingMethod, setSwitchingMethod] = useState(false);
  const [submitting, setSubmitting] = useState<
    null | 'PAID' | 'FAILED' | 'CANCELLED' | 'TIMEOUT'
  >(null);
  const [error, setError] = useState<string | null>(
    maHoaDon ? null : 'Thiếu mã hóa đơn thanh toán',
  );

  useEffect(() => {
    if (!maHoaDon) return;
    let active = true;
    const loadSession = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await memberPortalApi.getPaymentSession(maHoaDon);
        if (!active) return;
        const detail = res.data;
        setInvoice(detail);
        setSelectedMethod(detail.hinhThucThanhToan === 'Thẻ' ? 'Thẻ' : 'VNPay');
        if (detail.trangThai === 'Đã thanh toán') {
          memberCartStorage.clearItems();
          navigate(`/member/payment/${encodeURIComponent(detail.maHoaDon)}/result?outcome=PAID`, {
            replace: true,
          });
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Không thể tải phiên thanh toán');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadSession();

    return () => {
      active = false;
    };
  }, [maHoaDon, navigate]);

  const handleSelectMethod = async (method: 'VNPay' | 'Thẻ') => {
    if (!invoice || submitting || switchingMethod || method === selectedMethod) return;
    if (invoice.trangThai !== 'Chưa thanh toán' || invoice.paymentMode === 'DISABLED') return;
    setSelectedMethod(method);
    setSwitchingMethod(true);
    setError(null);
    try {
      const updated = await memberPortalApi.retryPayment(invoice.maHoaDon, method);
      setInvoice(updated.data);
    } catch (err) {
      setSelectedMethod(invoice.hinhThucThanhToan === 'Thẻ' ? 'Thẻ' : 'VNPay');
      setError(err instanceof Error ? err.message : 'Không thể đổi phương thức thanh toán');
    } finally {
      setSwitchingMethod(false);
    }
  };

  const handleSimulate = async (status: 'PAID' | 'FAILED' | 'CANCELLED' | 'TIMEOUT') => {
    if (!invoice || submitting || switchingMethod) return;
    setError(null);
    setSubmitting(status);
    try {
      await memberPortalApi.paymentCallback({
        maHoaDon: invoice.maHoaDon,
        status,
      });
      if (status === 'PAID') {
        memberCartStorage.clearItems();
      }
      navigate(
        `/member/payment/${encodeURIComponent(invoice.maHoaDon)}/result?outcome=${status}`,
        { replace: true },
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xử lý giao dịch mô phỏng');
      setSubmitting(null);
    }
  };

  const memberDisplayName = invoice?.member.hoTen ?? user?.displayName ?? 'Hội viên';
  const memberCode = invoice?.member.maHoiVien ?? '';
  const totalItemsCount =
    (invoice?.serviceItems.length ?? 0) + (invoice?.productItems.length ?? 0);
  const canSimulate =
    Boolean(invoice) &&
    invoice?.trangThai === 'Chưa thanh toán' &&
    invoice?.paymentMode !== 'DISABLED';

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#242424] flex flex-col font-sans antialiased">
      {/* Focused Payment Gateway Header */}
      <header className="h-16 px-4 sm:px-6 lg:px-8 border-b border-[#E5E7EB] bg-white flex items-center justify-between gap-3 sticky top-0 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#242424] text-white flex items-center justify-center shrink-0">
              <Dumbbell className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="text-[16px] font-semibold tracking-[-0.02em] text-[#242424] truncate">
              FitnessLife Payment
            </span>
          </div>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FFFBEB] text-[#92400E] border border-[#E5E7EB] font-mono text-[11px] font-medium shrink-0">
            TEST MODE
          </span>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <span className="hidden sm:inline-block text-[13px] text-[#676B75]">
            {memberDisplayName}
            {memberCode ? (
              <>
                {' · '}
                <span className="font-mono tabular-nums">{memberCode}</span>
              </>
            ) : null}
          </span>
          <Link
            to="/member/plans"
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#676B75] hover:text-[#242424] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Quay lại cửa hàng</span>
          </Link>
        </div>
      </header>

      {/* Main Centered Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[960px] w-full mx-auto flex flex-col justify-center gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.02em] text-[#242424]">
            Xác nhận thanh toán đơn hàng
          </h1>
          <p className="text-[14px] text-[#676B75]">
            Kiểm tra thông tin đơn hàng và chọn kết quả mô phỏng cho giao dịch thử nghiệm.
          </p>
        </div>

        {loading && (
          <div className="bg-white border border-[#E5E7EB] rounded-lg p-8 text-center text-[14px] text-[#676B75]">
            Đang tải thông tin phiên thanh toán...
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-lg px-4 py-3 text-[13px]"
          >
            {error}
          </div>
        )}

        {!loading && invoice && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column (7 cols): Order & Transaction Summary */}
            <section
              aria-label="Thông tin đơn hàng cần thanh toán"
              className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-lg p-5 sm:p-6 flex flex-col gap-6 min-w-0"
            >
              <header className="flex items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="text-[11px] font-medium text-[#676B75]">Mã đơn hàng</span>
                  <p className="font-mono text-[15px] font-semibold text-[#242424] tabular-nums break-all">
                    {invoice.maHoaDon}
                  </p>
                </div>
                {submitting ? (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#F3F4F6] border border-[#E5E7EB] text-[#242424] text-[11px] font-medium shrink-0">
                    Đang xử lý
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0 ${
                      invoice.trangThai === 'Chưa thanh toán'
                        ? 'bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]'
                        : invoice.trangThai === 'Đã thanh toán'
                          ? 'bg-[#F0FDF4] text-[#166534]'
                          : 'bg-[#F3F4F6] text-[#676B75] border border-[#E5E7EB]'
                    }`}
                  >
                    {invoice.trangThai === 'Chưa thanh toán' ? 'Chờ xác nhận' : invoice.trangThai}
                  </span>
                )}
              </header>

              {/* Payment Method Selector */}
              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-medium text-[#242424]">
                  Phương thức thanh toán
                </span>
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                  role="radiogroup"
                  aria-label="Chọn phương thức thanh toán"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selectedMethod === 'VNPay'}
                    disabled={!canSimulate || Boolean(submitting) || switchingMethod}
                    onClick={() => void handleSelectMethod('VNPay')}
                    className={`p-3 rounded-lg text-left flex items-center gap-2.5 transition-colors ${
                      selectedMethod === 'VNPay'
                        ? 'border-2 border-[#242424] bg-white'
                        : 'border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6]'
                    } disabled:opacity-60`}
                  >
                    <QrCode
                      className={`w-4 h-4 shrink-0 ${
                        selectedMethod === 'VNPay' ? 'text-[#242424]' : 'text-[#676B75]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[#242424]">VNPay</p>
                      <p className="text-[12px] text-[#676B75]">Ví / QR mô phỏng</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={selectedMethod === 'Thẻ'}
                    disabled={!canSimulate || Boolean(submitting) || switchingMethod}
                    onClick={() => void handleSelectMethod('Thẻ')}
                    className={`p-3 rounded-lg text-left flex items-center gap-2.5 transition-colors ${
                      selectedMethod === 'Thẻ'
                        ? 'border-2 border-[#242424] bg-white'
                        : 'border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6]'
                    } disabled:opacity-60`}
                  >
                    <CreditCard
                      className={`w-4 h-4 shrink-0 ${
                        selectedMethod === 'Thẻ' ? 'text-[#242424]' : 'text-[#676B75]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[#242424]">Thẻ</p>
                      <p className="text-[12px] text-[#676B75]">Thẻ nội địa / quốc tế</p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Purchased Items */}
              <div className="flex flex-col gap-2.5 pt-4 border-t border-[#E5E7EB]">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-medium text-[#676B75]">
                    Sản phẩm &amp; gói tập
                  </span>
                  <span className="text-[13px] text-[#676B75]">{totalItemsCount} mặt hàng</span>
                </div>

                <div className="flex flex-col gap-2">
                  {invoice.serviceItems.map((line) => (
                    <div
                      key={line.maGoi}
                      className="p-3 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-white border border-[#E5E7EB] flex items-center justify-center shrink-0 text-[#676B75]">
                          <Dumbbell className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-[#242424] truncate">
                            {line.tenGoi}
                          </p>
                          <p className="text-[12px] text-[#676B75] truncate">
                            {line.phanLoaiDichVu} · SL: {line.soLuong} · {invoice.maChiNhanh}
                          </p>
                        </div>
                      </div>
                      <p className="text-[14px] font-semibold text-[#242424] tabular-nums shrink-0">
                        {formatVnd(line.thanhTien)}
                      </p>
                    </div>
                  ))}

                  {invoice.productItems.map((line) => (
                    <div
                      key={line.maSanPham}
                      className="p-3 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-white border border-[#E5E7EB] flex items-center justify-center shrink-0 text-[#676B75]">
                          <Package className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-[#242424] truncate">
                            {line.tenSanPham}
                          </p>
                          <p className="text-[12px] text-[#676B75] truncate">
                            {line.loaiSanPham} · SL: {line.soLuong} · {invoice.maChiNhanh}
                          </p>
                        </div>
                      </div>
                      <p className="text-[14px] font-semibold text-[#242424] tabular-nums shrink-0">
                        {formatVnd(line.thanhTien)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total Amount */}
              <div className="pt-4 border-t border-[#E5E7EB] flex items-baseline justify-between gap-3">
                <span className="text-[14px] font-semibold text-[#242424]">
                  Tổng tiền thanh toán
                </span>
                <p className="text-[24px] leading-8 font-semibold text-[#242424] tabular-nums">
                  {formatVnd(invoice.thanhTien)}
                </p>
              </div>
            </section>

            {/* Right Column (5 cols): Simulation Actions & Processing State */}
            <aside
              aria-label="Mô phỏng kết quả thanh toán"
              className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-lg p-5 sm:p-6 flex flex-col gap-5 min-w-0"
            >
              <div className="p-3 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] flex items-start gap-2.5">
                <ShieldCheck
                  className="w-4 h-4 text-[#676B75] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-[13px] leading-[18px] text-[#676B75]">
                  Cổng thanh toán thử nghiệm (TEST MODE). Không thu thập số thẻ thật, mật khẩu
                  ngân hàng hay mã OTP.
                </p>
              </div>

              {invoice.paymentMode === 'DISABLED' && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[13px] text-[#991B1B]">
                  Chế độ thanh toán giả lập đang bị tắt trong môi trường hiện tại.
                </div>
              )}

              {invoice.trangThai === 'Đã hủy' && (
                <div className="p-3 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] text-[13px] text-[#676B75]">
                  Hóa đơn này đã bị hủy. Vui lòng tạo đơn hàng mới tại cửa hàng.
                </div>
              )}

              {invoice.isExpired && invoice.trangThai === 'Chưa thanh toán' && (
                <div className="p-3 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[12px] text-[#92400E]">
                  Đơn hàng này đã quá 15 phút kể từ lúc lập. Bạn vẫn có thể mô phỏng kết quả
                  hoặc hủy giao dịch trong TEST MODE.
                </div>
              )}

              {submitting && (
                <div className="p-4 rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] flex flex-col items-center justify-center text-center gap-2">
                  <div
                    className="w-7 h-7 rounded-full border-2 border-[#242424] border-t-transparent animate-spin"
                    aria-hidden="true"
                  />
                  <p className="text-[14px] font-semibold text-[#242424]">
                    Đang xác nhận giao dịch...
                  </p>
                  <p className="text-[13px] text-[#676B75]">Vui lòng chờ trong giây lát.</p>
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={!canSimulate || Boolean(submitting) || switchingMethod}
                  onClick={() => void handleSimulate('PAID')}
                  className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#242424] text-white text-[14px] font-medium hover:opacity-90 transition-opacity disabled:bg-[#F3F4F6] disabled:text-[#676B75] disabled:cursor-not-allowed"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Giả lập thanh toán thành công</span>
                </button>

                <button
                  type="button"
                  disabled={!canSimulate || Boolean(submitting) || switchingMethod}
                  onClick={() => void handleSimulate('FAILED')}
                  className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 rounded-lg border border-[#E5E7EB] bg-white text-[#E40014] text-[14px] font-medium hover:bg-[#FEF2F2] transition-colors disabled:bg-[#F3F4F6] disabled:text-[#676B75] disabled:cursor-not-allowed"
                >
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Giả lập thanh toán thất bại</span>
                </button>

                <button
                  type="button"
                  disabled={!canSimulate || Boolean(submitting) || switchingMethod}
                  onClick={() => void handleSimulate('CANCELLED')}
                  className="w-full h-10 inline-flex items-center justify-center px-4 rounded-lg text-[#676B75] hover:text-[#242424] hover:bg-[#F3F4F6] text-[13px] font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Hủy giao dịch
                </button>

                <button
                  type="button"
                  disabled={!canSimulate || Boolean(submitting) || switchingMethod}
                  onClick={() => void handleSimulate('TIMEOUT')}
                  className="w-full h-9 inline-flex items-center justify-center px-4 rounded-lg text-[#676B75] hover:text-[#242424] text-[12px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Giả lập hết hạn (Timeout)
                </button>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
