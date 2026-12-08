import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Calendar, CheckCircle2, Clock3, Eye, FileText, RefreshCw, Search, XCircle } from 'lucide-react';
import { Badge, Button, Card, Drawer, EmptyState, ErrorState, LoadingState, Modal, Pagination } from '../../components/ui';
import { invoicesApi } from '../../features/invoices/invoices.api';
import type { InvoiceDetail, InvoiceStatus } from '../../features/invoices/invoices.types';
import { useInvoices } from '../../features/invoices/useInvoices';
import { useAuth } from '../../hooks/useAuth';
import { ApiClientError } from '../../types/api.types';

const copy = {
  title: 'Quản lý hóa đơn',
  description: 'Tra cứu, xem chi tiết và quản lý hóa đơn tại chi nhánh.',
  summary: 'Tổng quan hóa đơn',
  total: 'Tổng hóa đơn',
  paid: 'Đã thanh toán',
  unpaid: 'Chờ thanh toán',
  cancelled: 'Đã hủy',
  periodPrefix: 'Kỳ báo cáo:',
  allTime: 'Toàn thời gian',
  paidDetail: 'Hợp lệ',
  unpaidDetail: 'Đang xử lý',
  cancelledDetail: 'Đã lưu vết',
  branchDetail: 'Tại chi nhánh',
  branchNote: 'Số tiền và chiết khấu được hệ thống tính toán tự động.',
  list: 'Danh sách hóa đơn',
  search: 'Tìm kiếm hóa đơn',
  searchPlaceholder: 'Mã hóa đơn, mã hội viên, tên hoặc SĐT...',
  dateFrom: 'Từ ngày',
  dateTo: 'Đến ngày',
  status: 'Trạng thái',
  channel: 'Kênh lập',
  payment: 'Phương thức thanh toán',
  allStatus: 'Tất cả trạng thái',
  allChannels: 'Tất cả kênh',
  allPayments: 'Tất cả phương thức',
  paidStatus: 'Đã thanh toán',
  unpaidStatus: 'Chờ thanh toán',
  cancelledStatus: 'Đã hủy',
  counter: 'Tại quầy',
  online: 'Online',
  invoiceId: 'Mã hóa đơn',
  member: 'Hội viên',
  created: 'Ngày lập',
  amount: 'Thành tiền',
  actions: 'Thao tác',
  details: 'Chi tiết hóa đơn',
  cancel: 'Hủy hóa đơn',
  cancelTitle: 'Xác nhận hủy hóa đơn',
  cancelReason: 'Lý do hủy hóa đơn *',
  cancelPlaceholder: 'Nhập lý do hủy (tối đa 255 ký tự)',
  cancelWarning: 'Thao tác này sẽ hủy hóa đơn và không thể hoàn tác.',
  confirmCancel: 'Xác nhận hủy',
  close: 'Đóng',
  noInvoices: 'Không tìm thấy hóa đơn',
  noInvoicesDescription: 'Thử thay đổi từ khóa hoặc bộ lọc để xem thêm kết quả.',
  noLineItems: 'Hóa đơn không có dòng hàng chi tiết.',
  lineItemsTitle: 'Chi tiết mặt hàng',
  product: 'Sản phẩm',
  service: 'Dịch vụ',
  quantity: 'SL',
  unitPrice: 'Đơn giá',
  totalLine: 'Thành tiền',
  subtotal: 'Tạm tính',
  discount: 'Giảm giá',
  requestFailed: 'Không thể tải chi tiết hóa đơn.',
  branch: 'Chi nhánh',
  staff: 'Nhân viên lập',
  phone: 'Số điện thoại',
  email: 'Email',
  paymentMethod: 'Thanh toán',
  channelName: 'Kênh',
  cancelError: 'Không thể hủy hóa đơn.',
  reasonRequired: 'Vui lòng nhập lý do hủy.',
  refresh: 'Tải lại',
  clearFilters: 'Xóa bộ lọc',
  previous: 'Trước',
  next: 'Sau',
  loading: 'Đang tải hóa đơn...',
  loadingDetails: 'Đang tải chi tiết...',
  cancellationPrefix: 'Lý do hủy:',
  pageOf: (current: number, total: number) => `Trang ${current}/${total}`,
  cancelling: 'Đang hủy...',
};
const PAGE_SIZE = 8;

const statusTone: Record<InvoiceStatus, 'warning' | 'success' | 'danger'> = {
  'Chưa thanh toán': 'warning',
  'Đã thanh toán': 'success',
  'Đã hủy': 'danger',
};

function currency(value: number | string): string {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
    .format(Number(value));
}

function dateTime(value: string): string {
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function isWithinDateRange(value: string, from: string, to: string): boolean {
  const date = value.slice(0, 10);
  return (!from || date >= from) && (!to || date <= to);
}

function shortDate(value: string): string {
  const [year, month, day] = value.split('-');
  return year && month && day ? `${day}/${month}/${year}` : value;
}

function Metric({ label, value, detail, icon }: { label: string; value: string; detail: string; icon: ReactNode }) {
  return (
    <Card style={{ padding: 16, borderRadius: 'var(--fl-radius-md)', boxShadow: 'none' }}>
      <div className="flex h-full flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-2">
          <p className="m-0 text-label-sm text-muted">{label}</p>
          <span className="shrink-0 text-muted" aria-hidden="true">{icon}</span>
        </div>
        <p className="m-0 text-headline-lg font-semibold tabular-nums text-on-background">{value}</p>
        <span className="text-body-sm text-muted">{detail}</span>
      </div>
    </Card>
  );
}

export function BranchInvoicesPage() {
  const { user } = useAuth();
  const { data, error, isLoading, retry } = useInvoices();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailRetryVersion, setDetailRetryVersion] = useState(0);
  const [detailRequest, setDetailRequest] = useState<{
    id: string;
    version: number;
    data: InvoiceDetail | null;
    error: string | null;
  } | null>(null);
  const [cancelTarget, setCancelTarget] = useState<{ id: string; status: InvoiceStatus } | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!selectedId) return;

    const controller = new AbortController();
    let active = true;
    invoicesApi.get(selectedId, controller.signal)
      .then((result) => {
        if (active) setDetailRequest({ id: selectedId, version: detailRetryVersion, data: result, error: null });
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setDetailRequest({
          id: selectedId,
          version: detailRetryVersion,
          data: null,
          error: requestError instanceof ApiClientError ? requestError.message : copy.requestFailed,
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedId, detailRetryVersion]);

  const isCurrentDetailRequest = selectedId !== null
    && detailRequest?.id === selectedId
    && detailRequest.version === detailRetryVersion;
  const detail = isCurrentDetailRequest ? detailRequest.data : null;
  const detailError = isCurrentDetailRequest ? detailRequest.error : null;
  const detailLoading = selectedId !== null && !isCurrentDetailRequest;

  const openInvoice = (invoiceId: string) => {
    setDetailRequest(null);
    setDetailRetryVersion((version) => version + 1);
    setSelectedId(invoiceId);
  };

  const filteredInvoices = useMemo(() => {
    const invoices = data ?? [];
    const query = search.trim().toLocaleLowerCase('vi');
    return invoices.filter((invoice) => {
      const matchesSearch = !query || [
        invoice.invoiceId,
        invoice.memberId,
        invoice.memberName,
        invoice.memberPhone,
      ].some((value) => value.toLocaleLowerCase('vi').includes(query));
      return matchesSearch
        && (!statusFilter || invoice.status === statusFilter)
        && (!channelFilter || invoice.channel === channelFilter)
        && (!paymentFilter || invoice.paymentMethod === paymentFilter)
        && isWithinDateRange(invoice.createdAt, dateFrom, dateTo);
    });
  }, [data, search, statusFilter, channelFilter, paymentFilter, dateFrom, dateTo]);

  const totals = useMemo(() => {
    const invoices = (data ?? []).filter((invoice) => isWithinDateRange(invoice.createdAt, dateFrom, dateTo));
    return {
      total: invoices.length,
      paid: invoices.filter((invoice) => invoice.status === 'Đã thanh toán').length,
      unpaid: invoices.filter((invoice) => invoice.status === 'Chưa thanh toán').length,
      cancelled: invoices.filter((invoice) => invoice.status === 'Đã hủy').length,
    };
  }, [data, dateFrom, dateTo]);
  const periodLabel = dateFrom || dateTo
    ? `${dateFrom ? shortDate(dateFrom) : '—'} – ${dateTo ? shortDate(dateTo) : '—'}`
    : copy.allTime;
  const periodSummary = `${copy.periodPrefix} ${periodLabel}`;
  const branchLabel = user?.branchName ?? user?.branchId ?? '—';
  const pageCount = Math.max(1, Math.ceil(filteredInvoices.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageInvoices = filteredInvoices.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setChannelFilter('');
    setPaymentFilter('');
    setDateFrom('');
    setDateTo('');
    setPage(0);
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    if (!cancelReason.trim()) {
      setCancelError(copy.reasonRequired);
      return;
    }
    setCancelling(true);
    setCancelError(null);
    try {
      await invoicesApi.cancel(cancelTarget.id, cancelReason.trim());
      setCancelTarget(null);
      setCancelReason('');
      retry();
      if (detail?.invoiceId === cancelTarget.id) setSelectedId(null);
    } catch (requestError) {
      setCancelError(requestError instanceof ApiClientError ? requestError.message : copy.cancelError);
    } finally {
      setCancelling(false);
    }
  };

  const closeCancel = () => {
    if (cancelling) return;
    setCancelTarget(null);
    setCancelReason('');
    setCancelError(null);
  };

  return (
    <div className="space-y-3">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="m-0 text-display-lg-mobile font-bold tracking-tight text-on-background sm:text-display-lg">
            {copy.title}
          </h1>
          <p className="mb-0 mt-2 max-w-2xl text-body-md text-muted">{copy.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-label-md text-on-background">
            <Calendar size={14} aria-hidden="true" />
            {periodSummary}
          </span>
          <Button variant="outline" onClick={retry} aria-label={copy.refresh}>
            <RefreshCw size={16} aria-hidden="true" />
            {copy.refresh}
          </Button>
        </div>
      </header>

      {error ? <ErrorState message={error} onRetry={retry} /> : isLoading ? (
        <LoadingState message={copy.loading} />
      ) : (
        <>
          <section aria-label="Chỉ số hóa đơn trong kỳ" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label={copy.total} value={totals.total.toLocaleString('vi-VN')} detail={`${periodLabel} · ${copy.branchDetail}`} icon={<FileText size={16} />} />
            <Metric label={copy.paid} value={totals.paid.toLocaleString('vi-VN')} detail={`${periodLabel} · ${copy.paidDetail}`} icon={<CheckCircle2 size={16} />} />
            <Metric label={copy.unpaid} value={totals.unpaid.toLocaleString('vi-VN')} detail={`${periodLabel} · ${copy.unpaidDetail}`} icon={<Clock3 size={16} />} />
            <Metric label={copy.cancelled} value={totals.cancelled.toLocaleString('vi-VN')} detail={`${periodLabel} · ${copy.cancelledDetail}`} icon={<XCircle size={16} />} />
          </section>

          <Card
            title={copy.list}
            actions={<Button variant="ghost" size="sm" onClick={clearFilters}>{copy.clearFilters}</Button>}
          >
            <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
              <label className="relative grid gap-1 text-label-md text-on-surface-variant sm:col-span-2 xl:col-span-2">
                <span>{copy.search}</span>
                <Search aria-hidden="true" className="absolute left-3 top-9 text-muted" size={16} />
                <input
                  aria-label={copy.search}
                  className="min-h-10 rounded-md border border-border bg-background pl-9 pr-3 text-body-md text-on-background focus-visible:outline-2 focus-visible:outline-focus-ring"
                  placeholder={copy.searchPlaceholder}
                  value={search}
                  onChange={(event) => { setSearch(event.currentTarget.value); setPage(0); }}
                />
              </label>
              <label className="grid gap-1 text-label-md text-on-surface-variant">
                <span>{copy.dateFrom}</span>
                <input aria-label={copy.dateFrom} className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md" type="date" value={dateFrom} onChange={(event) => { setDateFrom(event.currentTarget.value); setPage(0); }} />
              </label>
              <label className="grid gap-1 text-label-md text-on-surface-variant">
                <span>{copy.dateTo}</span>
                <input aria-label={copy.dateTo} className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md" type="date" value={dateTo} onChange={(event) => { setDateTo(event.currentTarget.value); setPage(0); }} />
              </label>
              <label className="grid gap-1 text-label-md text-on-surface-variant">
                <span>{copy.status}</span>
                <select aria-label={copy.status} className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md" value={statusFilter} onChange={(event) => { setStatusFilter(event.currentTarget.value); setPage(0); }}>
                  <option value="">{copy.allStatus}</option>
                  <option value="Đã thanh toán">{copy.paidStatus}</option>
                  <option value="Chưa thanh toán">{copy.unpaidStatus}</option>
                  <option value="Đã hủy">{copy.cancelledStatus}</option>
                </select>
              </label>
              <label className="grid gap-1 text-label-md text-on-surface-variant">
                <span>{copy.channel}</span>
                <select aria-label={copy.channel} className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md" value={channelFilter} onChange={(event) => { setChannelFilter(event.currentTarget.value); setPage(0); }}>
                  <option value="">{copy.allChannels}</option>
                  <option value="Offline">{copy.counter}</option>
                  <option value="Online">{copy.online}</option>
                </select>
              </label>
              <label className="grid gap-1 text-label-md text-on-surface-variant">
                <span>{copy.payment}</span>
                <select aria-label={copy.payment} className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md" value={paymentFilter} onChange={(event) => { setPaymentFilter(event.currentTarget.value); setPage(0); }}>
                  <option value="">{copy.allPayments}</option>
                  <option value="Tiền mặt">Tiền mặt</option>
                  <option value="VNPay">VNPay</option>
                  <option value="Thẻ">Thẻ</option>
                </select>
              </label>
            </div>
            <p className="mb-4 border-t border-border pt-3 text-body-sm text-muted">
              Hiển thị hóa đơn thuộc chi nhánh <span className="font-medium text-on-background">{branchLabel}</span>. {copy.branchNote}
            </p>

            {filteredInvoices.length === 0 ? (
              <EmptyState title={copy.noInvoices} description={copy.noInvoicesDescription} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-left text-body-sm">
                  <thead>
                    <tr className="border-b border-border text-label-md text-muted">
                      <th className="px-3 py-3 font-medium">{copy.invoiceId}</th>
                      <th className="px-3 py-3 font-medium">{copy.member}</th>
                      <th className="px-3 py-3 font-medium">{copy.created}</th>
                      <th className="px-3 py-3 font-medium">{copy.channel}</th>
                      <th className="px-3 py-3 text-right font-medium">{copy.amount}</th>
                      <th className="px-3 py-3 font-medium">{copy.status}</th>
                      <th className="px-3 py-3 text-right font-medium">{copy.actions}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageInvoices.map((invoice) => (
                      <tr key={invoice.invoiceId} className="border-b border-border last:border-0 hover:bg-surface/70">
                        <td className="px-3 py-3 font-mono text-body-sm">{invoice.invoiceId}</td>
                        <td className="px-3 py-3">
                          <div className="font-medium text-on-background">{invoice.memberName}</div>
                          <div className="mt-1 text-body-sm text-muted">{invoice.memberId} · {invoice.memberPhone}</div>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">{dateTime(invoice.createdAt)}</td>
                        <td className="px-3 py-3">{invoice.channel === 'Offline' ? copy.counter : copy.online}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{currency(invoice.total)}</td>
                        <td className="px-3 py-3"><Badge tone={statusTone[invoice.status]}>{invoice.status === 'Chưa thanh toán' ? copy.unpaid : invoice.status}</Badge></td>
                        <td className="px-3 py-3">
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="sm" onClick={() => openInvoice(invoice.invoiceId)} aria-label={`${copy.details} ${invoice.invoiceId}`}>
                              <Eye size={16} aria-hidden="true" />
                            </Button>
                            {invoice.status !== 'Đã hủy' && (
                              <Button variant="ghost" size="sm" onClick={() => setCancelTarget({ id: invoice.invoiceId, status: invoice.status })} aria-label={`${copy.cancel} ${invoice.invoiceId}`}>
                                <XCircle size={16} aria-hidden="true" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination
              page={currentPage}
              pageCount={pageCount}
              onPageChange={setPage}
              labels={{
                navigation: 'Phân trang hóa đơn',
                previous: copy.previous,
                next: copy.next,
                pageOf: copy.pageOf,
              }}
            />
          </Card>
        </>
      )}

      <Drawer open={selectedId !== null} title={copy.details} onClose={() => setSelectedId(null)}>
        {detailLoading ? <LoadingState message={copy.loadingDetails} /> : detailError ? (
          <ErrorState message={detailError} onRetry={() => {
            setDetailRequest(null);
            setDetailRetryVersion((version) => version + 1);
          }} />
        ) : detail ? (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="m-0 font-mono text-body-sm text-muted">{detail.invoiceId}</p>
                <h4 className="mb-0 mt-2 text-headline-sm font-semibold">{detail.memberName}</h4>
                <p className="mb-0 mt-1 text-body-sm text-muted">{detail.memberId} · {detail.memberPhone}</p>
              </div>
              <Badge tone={statusTone[detail.status]}>{detail.status}</Badge>
            </div>
            <dl className="grid grid-cols-2 gap-3 rounded-md bg-surface p-4 text-body-sm">
              <div><dt className="text-muted">{copy.created}</dt><dd className="mb-0 mt-1 font-medium">{dateTime(detail.createdAt)}</dd></div>
              <div><dt className="text-muted">{copy.branch}</dt><dd className="mb-0 mt-1 font-medium">{detail.branchName}</dd></div>
              <div><dt className="text-muted">{copy.channelName}</dt><dd className="mb-0 mt-1 font-medium">{detail.channel === 'Offline' ? copy.counter : copy.online}</dd></div>
              <div><dt className="text-muted">{copy.paymentMethod}</dt><dd className="mb-0 mt-1 font-medium">{detail.paymentMethod}</dd></div>
              <div><dt className="text-muted">{copy.staff}</dt><dd className="mb-0 mt-1 font-medium">{detail.staffName ?? '—'}</dd></div>
              <div><dt className="text-muted">{copy.email}</dt><dd className="mb-0 mt-1 break-all font-medium">{detail.memberEmail}</dd></div>
            </dl>
            <section>
              <h5 className="mb-3 mt-0 text-title-md font-semibold">{copy.lineItemsTitle}</h5>
              {detail.items.length === 0 ? <EmptyState title={copy.noLineItems} /> : (
                <div className="space-y-3">
                  {detail.items.map((item) => (
                    <div key={`${item.type}-${item.itemId}`} className="rounded-md border border-border p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="m-0 text-body-sm text-muted">{item.type === 'product' ? copy.product : copy.service} · {item.itemId}</p>
                          <p className="mb-0 mt-1 font-medium">{item.name}</p>
                        </div>
                        <span className="text-right text-body-sm tabular-nums">{currency(item.total)}</span>
                      </div>
                      <p className="mb-0 mt-2 text-body-sm text-muted">{copy.quantity}: {item.quantity} · {copy.unitPrice}: {currency(item.unitPrice)}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <dl className="space-y-2 border-t border-border pt-4 text-body-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted">{copy.subtotal}</dt><dd className="m-0 tabular-nums">{currency(detail.subtotal)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">{copy.discount}</dt><dd className="m-0 tabular-nums">−{currency(detail.discount)}</dd></div>
              <div className="flex justify-between gap-4 text-title-md font-semibold"><dt>{copy.amount}</dt><dd className="m-0 tabular-nums">{currency(detail.total)}</dd></div>
            </dl>
            {detail.cancellationReason && <p className="rounded-md bg-destructive-container p-3 text-body-sm text-on-destructive-container">{copy.cancellationPrefix} {detail.cancellationReason}</p>}
            {detail.status !== 'Đã hủy' && (
              <Button variant="danger" onClick={() => setCancelTarget({ id: detail.invoiceId, status: detail.status })}>
                <XCircle size={16} aria-hidden="true" />
                {copy.cancel}
              </Button>
            )}
          </div>
        ) : null}
      </Drawer>

      <Modal open={cancelTarget !== null} title={copy.cancelTitle} onClose={closeCancel}>
        <div className="space-y-4">
          <p className="m-0 text-body-md text-muted">{copy.cancelWarning}</p>
          <label className="grid gap-2 text-label-lg">
            <span>{copy.cancelReason}</span>
            <textarea
              aria-label={copy.cancelReason}
              className="min-h-28 rounded-md border border-border bg-background p-3 text-body-md focus-visible:outline-2 focus-visible:outline-focus-ring"
              maxLength={255}
              placeholder={copy.cancelPlaceholder}
              value={cancelReason}
              onChange={(event) => setCancelReason(event.currentTarget.value)}
            />
            <span className="text-right text-label-md text-muted">{cancelReason.length}/255</span>
          </label>
          {cancelError && <p role="alert" className="m-0 text-body-sm text-destructive">{cancelError}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={closeCancel} disabled={cancelling}>{copy.close}</Button>
            <Button variant="danger" onClick={confirmCancel} loading={cancelling} loadingLabel={copy.cancelling}>{copy.confirmCancel}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
