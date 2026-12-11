import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  CalendarPlus,
  Check,
  Clock,
  Dumbbell,
  Package,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  type MemberInvoiceDetailDto,
  memberPortalApi,
} from '../../services/memberPortalApi';
import { memberCartStorage } from '../../services/memberCartStorage';
import {
  formatDateTimeVn,
  formatIsoDateVn,
  formatVnd,
} from '../../utils/formatters';
import { isPtPackageType } from '../../utils/membershipStatus';

export function MemberPaymentResultPage() {
  const { maHoaDon = '' } = useParams<{ maHoaDon: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const outcomeParam = searchParams.get('outcome');

  const [invoice, setInvoice] = useState<MemberInvoiceDetailDto | null>(null);
  const [loading, setLoading] = useState(Boolean(maHoaDon));
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<string | null>(
    maHoaDon ? null : 'Thiếu mã hóa đơn',
  );

  useEffect(() => {
    if (!maHoaDon) return;
    let active = true;
    const loadResult = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await memberPortalApi.getInvoiceDetail(maHoaDon);
        if (!active) return;
        const detail = res.data;
        setInvoice(detail);
        if (detail.trangThai === 'Đã thanh toán') {
          memberCartStorage.clearItems();
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Không thể tải kết quả thanh toán');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadResult();

    return () => {
      active = false;
    };
  }, [maHoaDon]);

  const handleRetry = async () => {
    if (!invoice || retrying) return;
    if (invoice.trangThai === 'Chưa thanh toán') {
      navigate(`/member/payment/${encodeURIComponent(invoice.maHoaDon)}`);
      return;
    }
    setRetrying(true);
    setError(null);
    try {
      await memberPortalApi.retryPayment(invoice.maHoaDon);
      navigate(`/member/payment/${encodeURIComponent(invoice.maHoaDon)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thử lại thanh toán');
      setRetrying(false);
    }
  };

  const isPaid = invoice?.trangThai === 'Đã thanh toán';
  const hasPtPackage = Boolean(
    invoice?.serviceItems.some((s) => isPtPackageType(s.phanLoaiDichVu)) ||
      invoice?.registrations.some((r) => (r.soBuoiPTConLai ?? 0) > 0),
  );
  const hasService = (invoice?.serviceItems.length ?? 0) > 0;
  const totalItemsCount =
    (invoice?.serviceItems.length ?? 0) + (invoice?.productItems.length ?? 0);

  const getFailureMeta = (status: string) => {
    if (status === 'Đã hủy' || outcomeParam === 'CANCELLED') {
      return {
        heading: 'Giao dịch đã được hủy',
        desc: 'Bạn đã hủy thao tác thanh toán tại cổng thanh toán. Đơn hàng chưa được kích hoạt.',
        badge: 'Đã hủy',
        badgeClass: 'bg-[#F3F4F6] text-[#676B75] border border-[#E5E7EB]',
        iconWrapClass: 'border-[#E5E7EB] bg-[#F3F4F6] text-[#676B75]',
        Icon: X,
      };
    }
    if (outcomeParam === 'TIMEOUT') {
      return {
        heading: 'Phiên thanh toán đã hết hạn',
        desc: 'Phiên giao dịch đã quá thời gian chờ xác nhận. Tài khoản của bạn chưa bị trừ tiền.',
        badge: 'Hết hạn',
        badgeClass: 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]',
        iconWrapClass: 'border-[#E40014] bg-white text-[#E40014]',
        Icon: Clock,
      };
    }
    if (outcomeParam === 'FAILED') {
      return {
        heading: 'Thanh toán chưa thành công',
        desc: 'Giao dịch qua cổng thanh toán chưa thể hoàn tất hoặc đã bị từ chối. Tài khoản của bạn chưa bị trừ tiền.',
        badge: 'Thanh toán thất bại',
        badgeClass: 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]',
        iconWrapClass: 'border-[#E40014] bg-white text-[#E40014]',
        Icon: X,
      };
    }
    return {
      heading: 'Giao dịch đang chờ thanh toán',
      desc: 'Cổng thanh toán chưa nhận được xác nhận hoàn tất. Bạn có thể tiếp tục thanh toán cho đơn hàng này.',
      badge: 'Chờ thanh toán',
      badgeClass: 'bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]',
      iconWrapClass: 'border-[#B45309] bg-white text-[#B45309]',
      Icon: Clock,
    };
  };

  return (
    <div className="max-w-[1120px] w-full mx-auto flex flex-col gap-6">
      {loading && (
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-8 text-center text-[14px] text-[#676B75]">
          Đang xác minh kết quả giao dịch...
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

      {!loading && invoice && isPaid && (
        <>
          {/* Success Header */}
          <section
            aria-label="Xác nhận thanh toán"
            className="bg-white border border-[#E5E7EB] rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full border-2 border-[#15803D] bg-[#F0FDF4] text-[#15803D] flex items-center justify-center shrink-0">
                <Check className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1">
                <h1 className="text-[22px] sm:text-[24px] leading-8 font-semibold tracking-[-0.02em] text-[#242424]">
                  Thanh toán thành công!
                </h1>
                <p className="text-[14px] text-[#676B75]">
                  Đơn hàng của bạn đã được thanh toán thành công.
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:items-end gap-1 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#E5E7EB]">
              <span className="text-[11px] font-medium text-[#676B75]">Tổng thanh toán</span>
              <p className="text-[22px] sm:text-[24px] leading-8 font-semibold text-[#242424] tabular-nums">
                {formatVnd(invoice.thanhTien)}
              </p>
            </div>
          </section>

          {/* Two-Column Content */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column (7 cols) */}
            <div className="lg:col-span-7 flex flex-col gap-6 min-w-0">
              <section
                aria-label="Thông tin giao dịch"
                className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col gap-4"
              >
                <header className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5E7EB]">
                  <h2 className="text-[15px] font-semibold text-[#242424]">
                    Thông tin giao dịch
                  </h2>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F0FDF4] text-[#166534] text-[11px] font-medium">
                    Đã thanh toán
                  </span>
                </header>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <dt className="text-[12px] font-medium text-[#676B75]">Mã đơn hàng</dt>
                    <dd className="font-mono text-[13px] font-medium text-[#242424] tabular-nums break-all">
                      {invoice.maHoaDon}
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1">
                    <dt className="text-[12px] font-medium text-[#676B75]">Ngày thanh toán</dt>
                    <dd className="text-[14px] text-[#242424] tabular-nums">
                      {formatDateTimeVn(invoice.ngayLap)}
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1">
                    <dt className="text-[12px] font-medium text-[#676B75]">Phương thức</dt>
                    <dd className="text-[14px] text-[#242424]">
                      {invoice.hinhThucThanhToan} (giả lập)
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1">
                    <dt className="text-[12px] font-medium text-[#676B75]">Chi nhánh</dt>
                    <dd className="text-[14px] text-[#242424]">{invoice.tenChiNhanh}</dd>
                  </div>
                </dl>
              </section>

              {/* Purchased Registrations / Packages */}
              {invoice.registrations.map((reg) => {
                const matchedService = invoice.serviceItems.find(
                  (s) => s.maGoi === reg.maGoi,
                );
                const isPt =
                  (matchedService ? isPtPackageType(matchedService.phanLoaiDichVu) : false) ||
                  (reg.soBuoiPTConLai ?? 0) > 0;
                return (
                  <section
                    key={reg.maDangKy}
                    aria-label="Chi tiết gói đã mua"
                    className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col gap-4"
                  >
                    <header className="flex items-start justify-between gap-3">
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="text-[11px] font-medium text-[#676B75]">
                          {isPt ? 'Gói huấn luyện cá nhân' : 'Gói tập hội viên'}
                        </span>
                        <h2 className="text-[15px] font-semibold text-[#242424] break-words">
                          {reg.tenGoi}
                        </h2>
                      </div>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F0FDF4] text-[#166534] text-[11px] font-medium shrink-0">
                        {reg.trangThai === 'Đang hoạt động' ? 'Đã kích hoạt' : reg.trangThai}
                      </span>
                    </header>

                    <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-[#E5E7EB]">
                      <div className="flex flex-col gap-1">
                        <dt className="text-[12px] font-medium text-[#676B75]">
                          {isPt ? 'Số buổi khả dụng' : 'Quyền lợi'}
                        </dt>
                        <dd className="text-[14px] font-semibold text-[#242424] tabular-nums">
                          {isPt && reg.soBuoiPTConLai !== null
                            ? `${reg.soBuoiPTConLai} buổi`
                            : 'Theo gói'}
                        </dd>
                      </div>
                      <div className="flex flex-col gap-1">
                        <dt className="text-[12px] font-medium text-[#676B75]">Ngày bắt đầu</dt>
                        <dd className="text-[14px] text-[#242424] tabular-nums">
                          {formatIsoDateVn(reg.ngayBatDau)}
                        </dd>
                      </div>
                      <div className="flex flex-col gap-1">
                        <dt className="text-[12px] font-medium text-[#676B75]">Ngày hết hạn</dt>
                        <dd className="text-[14px] text-[#242424] tabular-nums">
                          {formatIsoDateVn(reg.ngayKetThuc)}
                        </dd>
                      </div>
                      <div className="flex flex-col gap-1">
                        <dt className="text-[12px] font-medium text-[#676B75]">Thành tiền</dt>
                        <dd className="text-[14px] font-semibold text-[#242424] tabular-nums">
                          {matchedService
                            ? formatVnd(matchedService.thanhTien)
                            : formatVnd(invoice.thanhTien)}
                        </dd>
                      </div>
                    </dl>
                  </section>
                );
              })}

              {/* Fallback if serviceItems exist without registrations */}
              {invoice.registrations.length === 0 &&
                invoice.serviceItems.map((line) => (
                  <section
                    key={line.maGoi}
                    aria-label="Chi tiết gói đã mua"
                    className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col gap-4"
                  >
                    <header className="flex items-start justify-between gap-3">
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="text-[11px] font-medium text-[#676B75]">
                          {isPtPackageType(line.phanLoaiDichVu)
                            ? 'Gói huấn luyện cá nhân'
                            : 'Gói tập hội viên'}
                        </span>
                        <h2 className="text-[15px] font-semibold text-[#242424] break-words">
                          {line.tenGoi}
                        </h2>
                      </div>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F0FDF4] text-[#166534] text-[11px] font-medium shrink-0">
                        Đã thanh toán
                      </span>
                    </header>
                    <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-3 border-t border-[#E5E7EB]">
                      <div className="flex flex-col gap-1">
                        <dt className="text-[12px] font-medium text-[#676B75]">Số lượng</dt>
                        <dd className="text-[14px] font-semibold text-[#242424] tabular-nums">
                          {line.soLuong}
                        </dd>
                      </div>
                      <div className="flex flex-col gap-1">
                        <dt className="text-[12px] font-medium text-[#676B75]">Đơn giá</dt>
                        <dd className="text-[14px] text-[#242424] tabular-nums">
                          {formatVnd(line.donGia)}
                        </dd>
                      </div>
                      <div className="flex flex-col gap-1">
                        <dt className="text-[12px] font-medium text-[#676B75]">Thành tiền</dt>
                        <dd className="text-[14px] font-semibold text-[#242424] tabular-nums">
                          {formatVnd(line.thanhTien)}
                        </dd>
                      </div>
                    </dl>
                  </section>
                ))}

              {/* Purchased Product Lines */}
              {invoice.productItems.length > 0 && (
                <section
                  aria-label="Sản phẩm đã mua"
                  className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col gap-4"
                >
                  <header className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-1 min-w-0">
                      <span className="text-[11px] font-medium text-[#676B75]">
                        Sản phẩm tại quầy
                      </span>
                      <h2 className="text-[15px] font-semibold text-[#242424]">
                        {invoice.productItems.map((p) => p.tenSanPham).join(', ')}
                      </h2>
                    </div>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F0FDF4] text-[#166534] text-[11px] font-medium shrink-0">
                      Đã thanh toán
                    </span>
                  </header>

                  <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-[#E5E7EB]">
                    <div className="flex flex-col gap-1">
                      <dt className="text-[12px] font-medium text-[#676B75]">Số lượng</dt>
                      <dd className="text-[14px] font-semibold text-[#242424] tabular-nums">
                        {invoice.productItems.reduce((acc, p) => acc + p.soLuong, 0)} sản phẩm
                      </dd>
                    </div>
                    <div className="flex flex-col gap-1">
                      <dt className="text-[12px] font-medium text-[#676B75]">Nhận tại</dt>
                      <dd className="text-[14px] text-[#242424]">{invoice.tenChiNhanh}</dd>
                    </div>
                    <div className="flex flex-col gap-1">
                      <dt className="text-[12px] font-medium text-[#676B75]">Kênh mua</dt>
                      <dd className="text-[14px] text-[#242424]">Cửa hàng hội viên</dd>
                    </div>
                    <div className="flex flex-col gap-1">
                      <dt className="text-[12px] font-medium text-[#676B75]">Thành tiền</dt>
                      <dd className="text-[14px] font-semibold text-[#242424] tabular-nums">
                        {formatVnd(
                          invoice.productItems.reduce((acc, p) => acc + p.thanhTien, 0),
                        )}
                      </dd>
                    </div>
                  </dl>
                </section>
              )}
            </div>

            {/* Right Column (5 cols): Next Step Section */}
            <aside
              aria-label="Bước tiếp theo"
              className="lg:col-span-5 bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg p-5 sm:p-6 flex flex-col gap-5 min-w-0"
            >
              <div className="flex flex-col gap-1.5">
                <h2 className="text-[20px] leading-7 font-semibold tracking-[-0.015em] text-[#242424]">
                  {hasPtPackage
                    ? 'Sẵn sàng cho buổi tập tiếp theo?'
                    : hasService
                      ? 'Gói tập của bạn đã sẵn sàng'
                      : 'Đơn hàng sản phẩm đã hoàn tất'}
                </h2>
                <p className="text-[14px] text-[#676B75]">
                  {hasPtPackage
                    ? 'Gói PT của bạn đã được kích hoạt. Chọn huấn luyện viên và đặt lịch tập ngay.'
                    : hasService
                      ? 'Thẻ hội viên điện tử đã được gia hạn. Bạn có thể check-in tại chi nhánh FitnessLife.'
                      : 'Vui lòng xuất trình mã đơn hàng tại quầy lễ tân chi nhánh đã chọn để nhận sản phẩm.'}
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                {hasPtPackage ? (
                  <Link
                    to="/member/pt-booking"
                    className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#242424] text-white text-[14px] font-medium hover:opacity-90 transition-opacity"
                  >
                    <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                    <span>Đặt lịch PT ngay</span>
                  </Link>
                ) : hasService ? (
                  <Link
                    to="/member"
                    className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#242424] text-white text-[14px] font-medium hover:opacity-90 transition-opacity"
                  >
                    <span>Xem gói tập của tôi</span>
                  </Link>
                ) : (
                  <Link
                    to={`/member/invoices/${encodeURIComponent(invoice.maHoaDon)}`}
                    className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#242424] text-white text-[14px] font-medium hover:opacity-90 transition-opacity"
                  >
                    <span>Xem chi tiết đơn hàng</span>
                  </Link>
                )}

                {hasService && (
                  <Link
                    to={`/member/invoices/${encodeURIComponent(invoice.maHoaDon)}`}
                    className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 rounded-lg border border-[#E5E7EB] bg-white text-[#242424] text-[14px] font-medium hover:bg-[#FAFAFA] transition-colors"
                  >
                    <span>Xem chi tiết đơn hàng</span>
                  </Link>
                )}
              </div>

              <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-4">
                <Link
                  to="/member/plans"
                  className="text-[13px] font-medium text-[#676B75] hover:text-[#242424] hover:underline"
                >
                  Tiếp tục mua sắm
                </Link>
                <Link
                  to="/member"
                  className="text-[13px] font-medium text-[#676B75] hover:text-[#242424] hover:underline"
                >
                  Về tổng quan
                </Link>
              </div>
            </aside>
          </div>
        </>
      )}

      {!loading &&
        invoice &&
        !isPaid &&
        (() => {
          const meta = getFailureMeta(invoice.trangThai);
          const StatusIcon = meta.Icon;
          return (
            <>
              {/* Failure/Cancelled/Pending Header */}
              <section
                aria-label="Trạng thái thanh toán"
                className="bg-white border border-[#E5E7EB] rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`w-12 h-12 rounded-full border-2 flex items-center justify-center shrink-0 ${meta.iconWrapClass}`}
                  >
                    <StatusIcon className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <h1 className="text-[22px] sm:text-[24px] leading-8 font-semibold tracking-[-0.02em] text-[#242424]">
                      {meta.heading}
                    </h1>
                    <p className="text-[14px] text-[#676B75]">{meta.desc}</p>
                  </div>
                </div>
                <div className="flex flex-col sm:items-end gap-1 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#E5E7EB]">
                  <span className="text-[11px] font-medium text-[#676B75]">Tổng đơn hàng</span>
                  <p className="text-[22px] sm:text-[24px] leading-8 font-semibold text-[#242424] tabular-nums">
                    {formatVnd(invoice.thanhTien)}
                  </p>
                </div>
              </section>

              {/* Two-Column Content */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column (7 cols) */}
                <div className="lg:col-span-7 flex flex-col gap-6 min-w-0">
                  <section
                    aria-label="Thông tin giao dịch"
                    className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col gap-4"
                  >
                    <header className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5E7EB]">
                      <h2 className="text-[15px] font-semibold text-[#242424]">
                        Thông tin giao dịch
                      </h2>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium ${meta.badgeClass}`}
                      >
                        {meta.badge}
                      </span>
                    </header>

                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1">
                        <dt className="text-[12px] font-medium text-[#676B75]">Mã đơn hàng</dt>
                        <dd className="font-mono text-[13px] font-medium text-[#242424] tabular-nums break-all">
                          {invoice.maHoaDon}
                        </dd>
                      </div>
                      <div className="flex flex-col gap-1">
                        <dt className="text-[12px] font-medium text-[#676B75]">Tổng tiền</dt>
                        <dd className="text-[14px] font-semibold text-[#242424] tabular-nums">
                          {formatVnd(invoice.thanhTien)}
                        </dd>
                      </div>
                      <div className="flex flex-col gap-1">
                        <dt className="text-[12px] font-medium text-[#676B75]">
                          Phương thức thanh toán
                        </dt>
                        <dd className="text-[14px] text-[#242424]">
                          {invoice.hinhThucThanhToan} (giả lập)
                        </dd>
                      </div>
                      <div className="flex flex-col gap-1">
                        <dt className="text-[12px] font-medium text-[#676B75]">Chi nhánh</dt>
                        <dd className="text-[14px] text-[#242424]">{invoice.tenChiNhanh}</dd>
                      </div>
                    </dl>
                  </section>

                  <section
                    aria-label="Tóm tắt sản phẩm đã chọn"
                    className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col gap-4"
                  >
                    <header className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
                      <h2 className="text-[15px] font-semibold text-[#242424]">
                        Tóm tắt đơn hàng
                      </h2>
                      <span className="text-[13px] text-[#676B75]">
                        {totalItemsCount} mặt hàng
                      </span>
                    </header>

                    <div className="flex flex-col gap-3">
                      {invoice.serviceItems.map((line) => (
                        <div
                          key={line.maGoi}
                          className="flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] flex items-center justify-center shrink-0 text-[#676B75]">
                              <Dumbbell className="w-4 h-4" aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[14px] font-semibold text-[#242424] truncate">
                                {line.tenGoi}
                              </p>
                              <p className="text-[12px] text-[#676B75]">
                                {line.phanLoaiDichVu} · SL: {line.soLuong}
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
                          className="flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] flex items-center justify-center shrink-0 text-[#676B75]">
                              <Package className="w-4 h-4" aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[14px] font-semibold text-[#242424] truncate">
                                {line.tenSanPham}
                              </p>
                              <p className="text-[12px] text-[#676B75]">
                                {line.loaiSanPham} · SL: {line.soLuong}
                              </p>
                            </div>
                          </div>
                          <p className="text-[14px] font-semibold text-[#242424] tabular-nums shrink-0">
                            {formatVnd(line.thanhTien)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                {/* Right Column (5 cols) */}
                <aside
                  aria-label="Thao tác tiếp theo"
                  className="lg:col-span-5 bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg p-5 sm:p-6 flex flex-col gap-5 min-w-0"
                >
                  <div className="flex flex-col gap-1.5">
                    <h2 className="text-[20px] leading-7 font-semibold tracking-[-0.015em] text-[#242424]">
                      Bạn muốn thực hiện bước nào?
                    </h2>
                    <p className="text-[13px] leading-[18px] text-[#676B75]">
                      Đơn hàng của bạn vẫn được lưu tạm. Bạn có thể thử thanh toán lại hoặc quay
                      về giỏ hàng để thay đổi phương thức.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {invoice.trangThai !== 'Đã hủy' && (
                      <button
                        type="button"
                        disabled={retrying}
                        onClick={() => void handleRetry()}
                        className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 rounded-lg bg-[#242424] text-white text-[14px] font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
                      >
                        <RefreshCw className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {retrying
                            ? 'Đang mở lại phiên...'
                            : outcomeParam === 'FAILED' || outcomeParam === 'TIMEOUT'
                              ? 'Thử lại thanh toán'
                              : 'Tiếp tục thanh toán'}
                        </span>
                      </button>
                    )}

                    <Link
                      to="/member/plans"
                      className="w-full h-11 inline-flex items-center justify-center px-4 rounded-lg border border-[#E5E7EB] bg-white text-[#242424] text-[14px] font-medium hover:bg-[#FAFAFA] transition-colors"
                    >
                      Quay về giỏ hàng
                    </Link>
                  </div>

                  <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-4">
                    <Link
                      to={`/member/invoices/${encodeURIComponent(invoice.maHoaDon)}`}
                      className="text-[13px] font-medium text-[#242424] hover:underline"
                    >
                      Xem đơn hàng
                    </Link>
                    <Link
                      to="/member/invoices"
                      className="text-[13px] font-medium text-[#676B75] hover:text-[#242424] hover:underline"
                    >
                      Lịch sử đơn hàng
                    </Link>
                  </div>
                </aside>
              </div>
            </>
          );
        })()}
    </div>
  );
}
