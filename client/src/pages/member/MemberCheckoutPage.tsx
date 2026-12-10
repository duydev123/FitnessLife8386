import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CreditCard,
  Dumbbell,
  MapPin,
  Minus,
  Package,
  Plus,
  QrCode,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, EmptyState } from '../../components/ui';
import {
  memberCartStorage,
  type MemberCartState,
} from '../../services/memberCartStorage';
import {
  memberPortalApi,
  type MemberOverviewDto,
} from '../../services/memberPortalApi';
import { ApiClientError } from '../../types/api.types';
import { formatVnd } from '../../utils/formatters';

export function MemberCheckoutPage() {
  const navigate = useNavigate();
  const [cartState, setCartState] = useState<MemberCartState>(() =>
    memberCartStorage.getCart(),
  );
  const [profile, setProfile] = useState<MemberOverviewDto['profile'] | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'VNPay' | 'Thẻ'>('VNPay');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
  );

  useEffect(() => {
    let active = true;
    void memberPortalApi
      .getOverview()
      .then((res) => {
        if (active) setProfile(res.data.profile);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  function updateQty(kind: 'package' | 'product', id: string, delta: number) {
    setCartState((prev) => {
      const nextItems = prev.items
        .map((x) => (x.kind === kind && x.id === id ? { ...x, qty: x.qty + delta } : x))
        .filter((x) => x.qty > 0);
      const next = { ...prev, items: nextItems };
      memberCartStorage.setCart(next);
      return next;
    });
  }

  async function handleConfirmCheckout() {
    if (submitting || cartState.items.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const receipt = await memberPortalApi.checkout({
        branchId: cartState.branchId,
        paymentMethod,
        idempotencyKey,
        serviceItems: cartState.items
          .filter((i) => i.kind === 'package')
          .map((i) => ({ maGoi: i.id, soLuong: i.qty })),
        productItems: cartState.items
          .filter((i) => i.kind === 'product')
          .map((i) => ({ maSanPham: i.id, soLuong: i.qty })),
      });
      navigate(`/member/payment/${encodeURIComponent(receipt.data.maHoaDon)}`);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Không thể khởi tạo đơn hàng thanh toán. Vui lòng thử lại.',
      );
      setSubmitting(false);
    }
  }

  const subtotal = cartState.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discountRate = profile?.tyLeChietKhau ?? 0;
  const discountAmount = Math.round(subtotal * discountRate);
  const estimatedTotal = Math.max(0, subtotal - discountAmount);

  if (cartState.items.length === 0) {
    return (
      <div className="max-w-[1120px] w-full mx-auto flex flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.02em] text-[#242424]">
            Thanh toán đơn hàng
          </h1>
          <p className="text-[14px] text-[#676B75]">
            Kiểm tra giỏ hàng và chọn phương thức thanh toán trực tuyến.
          </p>
        </header>
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-8">
          <EmptyState
            title="Giỏ hàng hiện đang trống"
            description="Vui lòng chọn gói tập hoặc sản phẩm tại Cửa hàng trước khi thanh toán."
            action={
              <Button variant="primary" onClick={() => navigate('/member/plans')}>
                <ShoppingBag size={15} aria-hidden="true" />
                Quay về Cửa hàng
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1120px] w-full mx-auto flex flex-col gap-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => navigate('/member/plans')}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#676B75] hover:text-[#242424] w-fit"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Quay lại cửa hàng</span>
          </button>
          <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.02em] text-[#242424]">
            Xác nhận thanh toán đơn hàng
          </h1>
          <p className="text-[14px] text-[#676B75]">
            Kiểm tra thông tin hội viên, chi nhánh, sản phẩm và chọn phương thức thanh toán.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3F4F6] border border-[#E5E7EB] text-[12px] font-medium text-[#242424] w-fit shrink-0">
          <MapPin className="w-3.5 h-3.5 text-[#676B75]" aria-hidden="true" />
          <span>{cartState.branchName}</span>
        </span>
      </header>

      {error && (
        <div
          role="alert"
          className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-lg px-4 py-3 text-[13px]"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-6 min-w-0">
          {/* Member & Branch Info */}
          <section
            aria-label="Thông tin hội viên và chi nhánh"
            className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col gap-4"
          >
            <h2 className="text-[15px] font-semibold text-[#242424] pb-3 border-b border-[#E5E7EB]">
              Thông tin đơn hàng
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <dt className="text-[12px] font-medium text-[#676B75]">Hội viên</dt>
                <dd className="text-[14px] font-semibold text-[#242424]">
                  {profile ? `${profile.hoTen} (${profile.maHoiVien})` : 'Đang tải...'}
                </dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-[12px] font-medium text-[#676B75]">Hạng thành viên</dt>
                <dd className="text-[14px] text-[#242424]">
                  {profile?.tenHang ?? '—'}
                  {discountRate > 0 ? ` (Ưu đãi ${Math.round(discountRate * 100)}%)` : ''}
                </dd>
              </div>
              <div className="flex flex-col gap-1 sm:col-span-2">
                <dt className="text-[12px] font-medium text-[#676B75]">Chi nhánh mua hàng</dt>
                <dd className="text-[14px] text-[#242424]">{cartState.branchName}</dd>
              </div>
            </dl>
          </section>

          {/* Payment Method */}
          <section
            aria-label="Phương thức thanh toán"
            className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col gap-3"
          >
            <h2 className="text-[15px] font-semibold text-[#242424]">
              Phương thức thanh toán trực tuyến
            </h2>
            <div
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              role="radiogroup"
              aria-label="Chọn phương thức thanh toán"
            >
              <button
                type="button"
                role="radio"
                aria-checked={paymentMethod === 'VNPay'}
                onClick={() => setPaymentMethod('VNPay')}
                className={`p-3.5 rounded-lg text-left flex items-center gap-3 transition-colors ${
                  paymentMethod === 'VNPay'
                    ? 'border-2 border-[#242424] bg-white'
                    : 'border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6]'
                }`}
              >
                <QrCode
                  className={`w-4 h-4 shrink-0 ${
                    paymentMethod === 'VNPay' ? 'text-[#242424]' : 'text-[#676B75]'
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
                aria-checked={paymentMethod === 'Thẻ'}
                onClick={() => setPaymentMethod('Thẻ')}
                className={`p-3.5 rounded-lg text-left flex items-center gap-3 transition-colors ${
                  paymentMethod === 'Thẻ'
                    ? 'border-2 border-[#242424] bg-white'
                    : 'border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6]'
                }`}
              >
                <CreditCard
                  className={`w-4 h-4 shrink-0 ${
                    paymentMethod === 'Thẻ' ? 'text-[#242424]' : 'text-[#676B75]'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#242424]">Thẻ</p>
                  <p className="text-[12px] text-[#676B75]">Thẻ nội địa / quốc tế</p>
                </div>
              </button>
            </div>
          </section>

          {/* Cart Items */}
          <section
            aria-label="Sản phẩm và gói tập đã chọn"
            className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col gap-4"
          >
            <header className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <h2 className="text-[15px] font-semibold text-[#242424]">
                Sản phẩm &amp; gói tập
              </h2>
              <span className="text-[13px] text-[#676B75]">
                {cartState.items.length} mặt hàng
              </span>
            </header>

            <div className="flex flex-col gap-3">
              {cartState.items.map((item) => (
                <div
                  key={`${item.kind}:${item.id}`}
                  className="p-3 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-white border border-[#E5E7EB] flex items-center justify-center shrink-0 text-[#676B75]">
                      {item.kind === 'package' ? (
                        <Dumbbell className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Package className="w-4 h-4" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[#242424] truncate">
                        {item.name}
                      </p>
                      <p className="text-[12px] text-[#676B75] tabular-nums">
                        {item.kind === 'package' ? 'Gói dịch vụ' : 'Sản phẩm'} · Đơn giá:{' '}
                        {formatVnd(item.price)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="inline-flex items-center border border-[#E5E7EB] bg-white rounded-lg">
                      <button
                        type="button"
                        aria-label={`Giảm số lượng ${item.name}`}
                        disabled={submitting}
                        onClick={() => updateQty(item.kind, item.id, -1)}
                        className="w-8 h-8 inline-flex items-center justify-center text-[#242424] hover:bg-[#F3F4F6] disabled:opacity-50"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="px-2.5 text-[13px] font-semibold tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        aria-label={`Tăng số lượng ${item.name}`}
                        disabled={submitting || item.kind === 'package'}
                        onClick={() => updateQty(item.kind, item.id, 1)}
                        className="w-8 h-8 inline-flex items-center justify-center text-[#242424] hover:bg-[#F3F4F6] disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <p className="text-[14px] font-semibold text-[#242424] tabular-nums min-w-[96px] text-right">
                      {formatVnd(item.price * item.qty)}
                    </p>

                    <button
                      type="button"
                      aria-label={`Xóa ${item.name}`}
                      disabled={submitting}
                      onClick={() => updateQty(item.kind, item.id, -item.qty)}
                      className="p-1.5 rounded text-[#676B75] hover:text-[#E40014] hover:bg-white transition-colors"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column (5 cols): Summary & Confirm */}
        <aside
          aria-label="Tổng kết thanh toán"
          className="lg:col-span-5 bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg p-5 sm:p-6 flex flex-col gap-5 min-w-0"
        >
          <h2 className="text-[15px] font-semibold text-[#242424] pb-3 border-b border-[#E5E7EB]">
            Tổng kết thanh toán
          </h2>

          <dl className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[14px] text-[#676B75]">Tạm tính</dt>
              <dd className="text-[14px] text-[#242424] tabular-nums">
                {formatVnd(subtotal)}
              </dd>
            </div>
            {discountAmount > 0 && (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[14px] text-[#676B75]">
                  Ưu đãi hạng ({profile?.tenHang})
                </dt>
                <dd className="text-[14px] text-[#15803D] tabular-nums">
                  -{formatVnd(discountAmount)}
                </dd>
              </div>
            )}
            <div className="pt-3 border-t border-[#E5E7EB] flex items-baseline justify-between gap-2">
              <dt className="text-[14px] font-semibold text-[#242424]">Tổng thanh toán</dt>
              <dd className="text-[22px] font-semibold text-[#242424] tabular-nums">
                {formatVnd(estimatedTotal)}
              </dd>
            </div>
          </dl>

          <p className="text-[12px] text-[#676B75]">
            Giá và ưu đãi chính thức sẽ được hệ thống tính toán lại từ cơ sở dữ liệu khi tạo
            hóa đơn chờ thanh toán.
          </p>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirmCheckout()}
              className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#242424] text-white text-[14px] font-medium hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? 'Đang khởi tạo giao dịch...' : 'Xác nhận thanh toán'}
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => navigate('/member/plans')}
              className="w-full h-11 inline-flex items-center justify-center px-4 rounded-lg border border-[#E5E7EB] bg-white text-[#242424] text-[14px] font-medium hover:bg-[#FAFAFA] transition-colors disabled:opacity-60"
            >
              Quay lại giỏ hàng
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
