import '../../styles/cal-portal.css';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarPlus,
  Dumbbell,
  Package,
} from 'lucide-react';
import {
  Badge,
  Button,
  ErrorState,
  LoadingState,
} from '../../components/ui';
import {
  type MemberInvoiceDetailDto,
  memberPortalApi,
} from '../../services/memberPortalApi';
import {
  formatDateTimeVn,
  formatIsoDateVn,
  formatVnd,
} from '../../utils/formatters';

export function MemberInvoiceDetailPage() {
  const { maHoaDon = '' } = useParams<{ maHoaDon: string }>();

  const [invoice, setInvoice] = useState<MemberInvoiceDetailDto | null>(null);
  const [loading, setLoading] = useState(Boolean(maHoaDon));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(
    maHoaDon ? null : 'Thiếu mã đơn hàng',
  );

  useEffect(() => {
    if (!maHoaDon) return;
    let active = true;
    const loadDetail = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await memberPortalApi.getInvoiceDetail(maHoaDon);
        if (active) setInvoice(res.data);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Không thể tải chi tiết đơn hàng');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadDetail();

    return () => {
      active = false;
    };
  }, [maHoaDon]);

  const handleCancel = async () => {
    if (!invoice || busy) return;
    setBusy(true);
    setError(null);
    try {
      await memberPortalApi.cancelPendingPayment(invoice.maHoaDon);
      const refreshed = await memberPortalApi.getInvoiceDetail(invoice.maHoaDon);
      setInvoice(refreshed.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể hủy đơn hàng');
    } finally {
      setBusy(false);
    }
  };

  const getStatusBadge = (status: string): { label: string; tone: 'success' | 'warning' | 'neutral' } => {
    switch (status) {
      case 'Đã thanh toán':
        return { label: 'Đã thanh toán', tone: 'success' };
      case 'Chưa thanh toán':
        return { label: 'Chờ thanh toán', tone: 'warning' };
      case 'Đã hủy':
        return { label: 'Đã hủy', tone: 'neutral' };
      default:
        return { label: status, tone: 'neutral' };
    }
  };

  const totalItems =
    (invoice?.serviceItems.length ?? 0) + (invoice?.productItems.length ?? 0);

  return (
    <div className="cal-portal flex flex-col gap-6 text-zinc-950">
      {loading && (
        <div className="rounded-2xl border border-zinc-300 bg-white p-6 cal-shadow-card">
          <LoadingState message="Đang tải chi tiết đơn hàng..." />
        </div>
      )}

      {!loading && error && !invoice && (
        <div className="rounded-2xl border border-zinc-300 bg-white p-6 cal-shadow-card">
          <ErrorState message={error} />
        </div>
      )}

      {error && invoice && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {!loading &&
        invoice &&
        (() => {
          const badge = getStatusBadge(invoice.trangThai);
          return (
            <>
              {/* Order Header */}
              <section
                aria-label="Thông tin đầu trang đơn hàng"
                className="flex flex-col gap-1.5 pb-4 border-b border-zinc-200"
              >
                <Link
                  to="/member/invoices"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-950 w-fit"
                >
                  <ArrowLeft size={15} aria-hidden="true" />
                  <span>Quay lại danh sách đơn hàng</span>
                </Link>
                <div className="flex flex-wrap items-center gap-3 mt-1">
                  <h1 className="m-0 font-mono text-3xl font-bold tracking-tight text-zinc-950 tabular-nums break-all">
                    {invoice.maHoaDon}
                  </h1>
                  <Badge tone={badge.tone}>{badge.label}</Badge>
                </div>
                <p className="m-0 text-sm text-zinc-600 tabular-nums">
                  Ngày mua: {formatDateTimeVn(invoice.ngayLap)}
                </p>
              </section>

              {/* Two-Column Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column (8 cols) */}
                <div className="lg:col-span-8 flex flex-col gap-6 min-w-0">
                  {/* Transaction Information */}
                  <section
                    aria-label="Thông tin giao dịch"
                    className="rounded-2xl border border-zinc-300 bg-white p-5 sm:p-6 cal-shadow-card flex flex-col gap-4"
                  >
                    <h2 className="m-0 text-base font-bold text-zinc-950 pb-3 border-b border-zinc-200">
                      Thông tin giao dịch
                    </h2>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1">
                        <dt className="text-xs font-medium text-zinc-500">Hội viên</dt>
                        <dd className="text-sm font-semibold text-zinc-950">
                          {invoice.member.hoTen} ({invoice.member.maHoiVien})
                        </dd>
                      </div>
                      <div className="flex flex-col gap-1">
                        <dt className="text-xs font-medium text-zinc-500">Chi nhánh</dt>
                        <dd className="text-sm text-zinc-950">{invoice.tenChiNhanh}</dd>
                      </div>
                      <div className="flex flex-col gap-1">
                        <dt className="text-xs font-medium text-zinc-500">Kênh mua hàng</dt>
                        <dd className="text-sm text-zinc-950">{invoice.kenhLap}</dd>
                      </div>
                      <div className="flex flex-col gap-1">
                        <dt className="text-xs font-medium text-zinc-500">
                          Phương thức thanh toán
                        </dt>
                        <dd className="text-sm text-zinc-950">{invoice.hinhThucThanhToan}</dd>
                      </div>
                      <div className="flex flex-col gap-1">
                        <dt className="text-xs font-medium text-zinc-500">Ngày lập đơn</dt>
                        <dd className="text-sm text-zinc-950 tabular-nums">
                          {formatDateTimeVn(invoice.ngayLap)}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  {/* Purchased Items */}
                  <section
                    aria-label="Danh sách sản phẩm và gói tập"
                    className="rounded-2xl border border-zinc-300 bg-white overflow-hidden cal-shadow-card"
                  >
                    <header className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
                      <h2 className="m-0 text-base font-bold text-zinc-950">
                        Sản phẩm &amp; gói tập đã mua
                      </h2>
                      <span className="text-xs font-medium text-zinc-600">
                        {totalItems} mặt hàng
                      </span>
                    </header>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-zinc-200 bg-zinc-50">
                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-600">
                              Mặt hàng
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-600 text-center">
                              Số lượng
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-600 text-right">
                              Đơn giá
                            </th>
                            <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-600 text-right">
                              Thành tiền
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200">
                          {invoice.serviceItems.map((line) => (
                            <tr key={line.maGoi}>
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center justify-center shrink-0 text-zinc-700">
                                    <Dumbbell size={16} aria-hidden="true" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="m-0 text-sm font-semibold text-zinc-950">
                                      {line.tenGoi}
                                    </p>
                                    <p className="m-0 text-xs text-zinc-500">
                                      {line.phanLoaiDichVu}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3.5 text-center text-sm text-zinc-950 tabular-nums whitespace-nowrap">
                                {line.soLuong}
                              </td>
                              <td className="px-4 py-3.5 text-right text-sm text-zinc-950 tabular-nums whitespace-nowrap">
                                {formatVnd(line.donGia)}
                              </td>
                              <td className="px-5 py-3.5 text-right text-sm font-semibold text-zinc-950 tabular-nums whitespace-nowrap">
                                {formatVnd(line.thanhTien)}
                              </td>
                            </tr>
                          ))}

                          {invoice.productItems.map((line) => (
                            <tr key={line.maSanPham}>
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center justify-center shrink-0 text-zinc-700">
                                    <Package size={16} aria-hidden="true" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="m-0 text-sm font-semibold text-zinc-950">
                                      {line.tenSanPham}
                                    </p>
                                    <p className="m-0 text-xs text-zinc-500">
                                      {line.loaiSanPham}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3.5 text-center text-sm text-zinc-950 tabular-nums whitespace-nowrap">
                                {line.soLuong}
                              </td>
                              <td className="px-4 py-3.5 text-right text-sm text-zinc-950 tabular-nums whitespace-nowrap">
                                {formatVnd(line.donGia)}
                              </td>
                              <td className="px-5 py-3.5 text-right text-sm font-semibold text-zinc-950 tabular-nums whitespace-nowrap">
                                {formatVnd(line.thanhTien)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  {/* Membership Activation */}
                  {invoice.registrations.length > 0 && (
                    <section
                      aria-label="Trạng thái kích hoạt gói tập"
                      className="rounded-2xl border border-zinc-300 bg-white p-5 sm:p-6 cal-shadow-card flex flex-col gap-4"
                    >
                      <header className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-200">
                        <h2 className="m-0 text-base font-bold text-zinc-950">
                          Kích hoạt gói tập
                        </h2>
                        <Badge tone={invoice.trangThai === 'Đã thanh toán' ? 'success' : 'neutral'}>
                          {invoice.trangThai === 'Đã thanh toán' ? 'Đã kích hoạt' : 'Chưa kích hoạt'}
                        </Badge>
                      </header>

                      <div className="flex flex-col gap-4">
                        {invoice.registrations.map((reg) => (
                          <dl
                            key={reg.maDangKy}
                            className="grid grid-cols-2 sm:grid-cols-4 gap-4"
                          >
                            <div className="flex flex-col gap-1">
                              <dt className="text-xs font-medium text-zinc-500">Trạng thái</dt>
                              <dd className="text-sm font-semibold text-zinc-950">
                                {reg.trangThai === 'Đang hoạt động'
                                  ? 'Đang hoạt động'
                                  : reg.trangThai}
                              </dd>
                            </div>
                            <div className="flex flex-col gap-1">
                              <dt className="text-xs font-medium text-zinc-500">Ngày bắt đầu</dt>
                              <dd className="text-sm text-zinc-950 tabular-nums">
                                {formatIsoDateVn(reg.ngayBatDau)}
                              </dd>
                            </div>
                            <div className="flex flex-col gap-1">
                              <dt className="text-xs font-medium text-zinc-500">Ngày hết hạn</dt>
                              <dd className="text-sm text-zinc-950 tabular-nums">
                                {formatIsoDateVn(reg.ngayKetThuc)}
                              </dd>
                            </div>
                            <div className="flex flex-col gap-1">
                              <dt className="text-xs font-medium text-zinc-500">
                                {reg.soBuoiPTConLai !== null
                                  ? 'Buổi PT khả dụng'
                                  : 'Gói dịch vụ'}
                              </dt>
                              <dd className="text-sm font-semibold text-zinc-950 tabular-nums">
                                {reg.soBuoiPTConLai !== null
                                  ? `${reg.soBuoiPTConLai} buổi`
                                  : reg.tenGoi}
                              </dd>
                            </div>
                          </dl>
                        ))}
                      </div>
                    </section>
                  )}
                </div>

                {/* Right Column (4 cols): Order Summary & Actions */}
                <aside
                  aria-label="Tổng kết đơn hàng"
                  className="lg:col-span-4 rounded-2xl border border-zinc-300 bg-white p-5 sm:p-6 cal-shadow-card flex flex-col gap-5 min-w-0"
                >
                  <h2 className="m-0 text-base font-bold text-zinc-950 pb-3 border-b border-zinc-200">
                    Tổng kết thanh toán
                  </h2>

                  <dl className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-sm text-zinc-600">Tạm tính</dt>
                      <dd className="text-sm text-zinc-950 tabular-nums">
                        {formatVnd(invoice.tongTien)}
                      </dd>
                    </div>
                    {invoice.giamGia > 0 && (
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-sm text-zinc-600">
                          Giảm giá (Hạng {invoice.member.tenHang})
                        </dt>
                        <dd className="text-sm font-medium text-emerald-700 tabular-nums">
                          -{formatVnd(invoice.giamGia)}
                        </dd>
                      </div>
                    )}
                    <div className="pt-3 border-t border-zinc-200 flex items-baseline justify-between gap-2">
                      <dt className="text-sm font-bold text-zinc-950">Tổng thanh toán</dt>
                      <dd className="text-xl font-bold text-zinc-950 tabular-nums">
                        {formatVnd(invoice.thanhTien)}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex flex-col gap-2.5 pt-3 border-t border-zinc-200">
                    {invoice.trangThai === 'Đã thanh toán' && (
                      <>
                        <Link to="/member/pt-booking">
                          <Button
                            variant="primary"
                            className="w-full rounded-xl cal-shadow-btn-primary"
                          >
                            <CalendarPlus size={16} aria-hidden="true" />
                            Đặt lịch PT
                          </Button>
                        </Link>
                        <Link to="/member">
                          <Button
                            variant="outline"
                            className="w-full rounded-xl cal-shadow-btn-outline"
                          >
                            Xem gói tập của tôi
                          </Button>
                        </Link>
                      </>
                    )}

                    {invoice.trangThai === 'Chưa thanh toán' && (
                      <>
                        <Link to={`/member/payment/${encodeURIComponent(invoice.maHoaDon)}`}>
                          <Button
                            variant="primary"
                            className="w-full rounded-xl cal-shadow-btn-primary"
                          >
                            Tiếp tục thanh toán
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          disabled={busy}
                          onClick={() => void handleCancel()}
                          className="w-full rounded-xl text-red-700 border-zinc-300 hover:bg-red-50"
                        >
                          {busy ? 'Đang hủy...' : 'Hủy đơn hàng'}
                        </Button>
                      </>
                    )}

                    {invoice.trangThai === 'Đã hủy' && (
                      <Link to="/member/plans">
                        <Button
                          variant="primary"
                          className="w-full rounded-xl cal-shadow-btn-primary"
                        >
                          Mua lại tại cửa hàng
                        </Button>
                      </Link>
                    )}

                    <Link
                      to="/member/invoices"
                      className="w-full h-10 inline-flex items-center justify-center rounded-xl text-zinc-600 hover:text-zinc-950 text-sm font-medium"
                    >
                      Quay lại danh sách đơn hàng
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
