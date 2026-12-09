import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, CircleAlert, ClipboardList, Eye, Layers, Package, Plus, RefreshCw, Search, X } from 'lucide-react';
import { Badge, Button, Card, Drawer, EmptyState, ErrorState, LoadingState, Modal, Pagination } from '../../components/ui';
import { inventoryApi } from '../../features/inventory/inventory.api';
import type { InventoryStock, InventoryTransfer, TransferItemInput } from '../../features/inventory/inventory.types';
import { useInventory } from '../../features/inventory/useInventory';
import { useAuth } from '../../hooks/useAuth';
import { ApiClientError } from '../../types/api.types';

const copy = {
  title: 'Kho hàng & chuyển kho',
  description: 'Theo dõi tồn kho và điều phối hàng hóa giữa các chi nhánh.',
  stockTab: 'Tồn kho',
  transfersTab: 'Phiếu chuyển kho',
  stockTitle: 'Danh mục tồn kho chi nhánh',
  transferTitle: 'Danh sách phiếu chuyển kho',
  allProducts: 'Mặt hàng trong kho',
  totalUnits: 'Tổng số lượng tồn',
  lowStock: 'Sắp hết hàng',
  outOfStock: 'Hết hàng',
  pending: 'Phiếu chờ duyệt',
  productCountDetail: 'Đang quản lý tại chi nhánh',
  unitsDetail: 'Đơn vị sản phẩm khả dụng',
  lowStockDetail: 'Theo ngưỡng cảnh báo cấu hình',
  pendingDetail: 'Liên quan đến chi nhánh',
  searchProduct: 'Tìm kiếm sản phẩm',
  searchProductPlaceholder: 'Mã hoặc tên sản phẩm...',
  stockStatus: 'Trạng thái tồn kho',
  allStatuses: 'Tất cả trạng thái',
  available: 'Còn hàng',
  sortBy: 'Sắp xếp theo',
  defaultSort: 'Mặc định',
  ascending: 'Tên sản phẩm (A–Z)',
  descending: 'Tên sản phẩm (Z–A)',
  quantityAsc: 'Số lượng tồn (Thấp → Cao)',
  quantityDesc: 'Số lượng tồn (Cao → Thấp)',
  productCode: 'Mã sản phẩm',
  productName: 'Tên sản phẩm',
  unitPrice: 'Đơn giá',
  quantity: 'Số lượng tồn',
  status: 'Trạng thái',
  actions: 'Thao tác',
  searchTransfer: 'Tìm mã phiếu',
  searchTransferPlaceholder: 'Nhập mã phiếu chuyển...',
  direction: 'Luồng chuyển',
  allDirections: 'Tất cả',
  outgoing: 'Chuyển đi',
  incoming: 'Nhận về',
  allTransferStatus: 'Tất cả trạng thái',
  relatedBranch: 'Chi nhánh liên quan',
  transferId: 'Mã phiếu',
  fromBranch: 'Chi nhánh xuất',
  toBranch: 'Chi nhánh nhập',
  createdAt: 'Ngày lập',
  requestedBy: 'Người lập',
  createTransfer: 'Lập phiếu chuyển kho',
  createTitle: 'Lập phiếu chuyển kho',
  destination: 'Chi nhánh nhập *',
  chooseBranch: 'Chọn chi nhánh nhận...',
  chooseProduct: 'Chọn sản phẩm chuyển',
  addItem: 'Thêm sản phẩm',
  removeItem: 'Xóa sản phẩm',
  noProducts: 'Không có sản phẩm tồn kho khả dụng để chuyển.',
  transferDetail: 'Chi tiết phiếu chuyển kho',
  stockDetail: 'Chi tiết tồn kho',
  noStock: 'Không tìm thấy sản phẩm tồn kho.',
  noTransfers: 'Chưa có phiếu chuyển kho',
  noTransfersDescription: 'Các phiếu chuyển đi hoặc nhận về sẽ xuất hiện tại đây.',
  close: 'Đóng',
  submitTransfer: 'Tạo phiếu',
  confirmAction: 'Xác nhận thao tác',
  approve: 'Duyệt phiếu',
  reject: 'Từ chối phiếu',
  approved: 'Duyệt',
  rejected: 'Từ chối',
  cancel: 'Hủy',
  confirm: 'Xác nhận',
  refresh: 'Tải lại',
  loadFailed: 'Không thể tải dữ liệu kho.',
  actionFailed: 'Không thể xử lý phiếu chuyển.',
  createFailed: 'Không thể tạo phiếu chuyển.',
  transferItems: 'Sản phẩm chuyển',
  availableQuantity: 'Khả dụng',
  transferQuantity: 'SL chuyển',
  invalidItems: 'Chọn chi nhánh nhận và ít nhất một sản phẩm với số lượng hợp lệ.',
  clearFilters: 'Xóa bộ lọc',
  fromDate: 'Từ ngày',
  toDate: 'Đến ngày',
  allBranches: 'Tất cả chi nhánh',
  chooseProductOption: 'Chọn sản phẩm...',
  previous: 'Trước',
  next: 'Sau',
  loading: 'Đang tải dữ liệu kho...',
  stockView: 'Chế độ quản lý kho',
  normalStock: 'Bình thường',
  lowStockStatus: 'Sắp hết hàng',
  pendingStatus: 'Chờ duyệt',
  inTransitStatus: 'Đang chuyển',
  completeStatus: 'Hoàn thành',
  cancelledStatus: 'Hủy',
  completeLabel: 'Hoàn tất',
  cancelledLabel: 'Đã hủy',
  productType: 'Loại sản phẩm',
  warningThreshold: 'Ngưỡng cảnh báo',
  approvePrompt: (id: string) => `Bạn có chắc muốn duyệt phiếu ${id}?`,
  rejectPrompt: (id: string) => `Bạn có chắc muốn từ chối phiếu ${id}?`,
  pageOf: (current: number, total: number) => `Trang ${current}/${total}`,
  creating: 'Đang tạo...',
  processing: 'Đang xử lý...',
};
const PAGE_SIZE = 8;

type Tab = 'stock' | 'transfers';
type StockSort = 'default' | 'name-asc' | 'name-desc' | 'quantity-asc' | 'quantity-desc';

function currency(value: number | string): string {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
    .format(Number(value));
}

function dateTime(value: string): string {
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function stockTone(status: InventoryStock['status']): 'success' | 'warning' | 'danger' {
  if (status === 'Hết hàng') return 'danger';
  return status === 'Sắp hết hàng' ? 'warning' : 'success';
}

function stockStatusLabel(status: InventoryStock['status']): string {
  return status === 'Bình thường' ? copy.available : status;
}

function transferTone(status: InventoryTransfer['status']): 'warning' | 'success' | 'danger' | 'neutral' {
  if (status === 'Chờ duyệt') return 'warning';
  if (status === 'Hoàn thành') return 'success';
  if (status === 'Hủy') return 'danger';
  return 'neutral';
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

export function BranchInventoryPage() {
  const { user } = useAuth();
  const { stock, branches, transfers, error, isLoading, retry } = useInventory();
  const [tab, setTab] = useState<Tab>('stock');
  const [stockSearch, setStockSearch] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [stockSort, setStockSort] = useState<StockSort>('default');
  const [transferSearch, setTransferSearch] = useState('');
  const [transferDirection, setTransferDirection] = useState('');
  const [transferStatus, setTransferStatus] = useState('');
  const [relatedBranchId, setRelatedBranchId] = useState('');
  const [stockPage, setStockPage] = useState(0);
  const [transferPage, setTransferPage] = useState(0);
  const [transferDateFrom, setTransferDateFrom] = useState('');
  const [transferDateTo, setTransferDateTo] = useState('');
  const [stockDetail, setStockDetail] = useState<InventoryStock | null>(null);
  const [selectedTransfer, setSelectedTransfer] = useState<InventoryTransfer | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [destinationId, setDestinationId] = useState('');
  const [formItems, setFormItems] = useState<TransferItemInput[]>([{ productId: '', quantity: 1 }]);
  const [formError, setFormError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [reviewAction, setReviewAction] = useState<'APPROVE' | 'REJECT' | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState(false);

  const usableStock = (stock ?? []).filter((item) => Number(item.quantity) > 0);
  const filteredStock = useMemo(() => {
    const query = stockSearch.trim().toLocaleLowerCase('vi');
    const result = (stock ?? []).filter((item) =>
      (!query || `${item.productId} ${item.productName}`.toLocaleLowerCase('vi').includes(query))
      && (!stockStatus || item.status === stockStatus));
    if (stockSort === 'name-asc') result.sort((a, b) => a.productName.localeCompare(b.productName, 'vi'));
    if (stockSort === 'name-desc') result.sort((a, b) => b.productName.localeCompare(a.productName, 'vi'));
    if (stockSort === 'quantity-asc') result.sort((a, b) => Number(a.quantity) - Number(b.quantity));
    if (stockSort === 'quantity-desc') result.sort((a, b) => Number(b.quantity) - Number(a.quantity));
    return result;
  }, [stock, stockSearch, stockStatus, stockSort]);

  const filteredTransfers = useMemo(() => {
    const query = transferSearch.trim().toLocaleLowerCase('vi');
    return (transfers ?? []).filter((transfer) => {
      const directionMatch = !transferDirection
        || (transferDirection === 'outgoing' && transfer.fromBranchId === user?.branchId)
        || (transferDirection === 'incoming' && transfer.toBranchId === user?.branchId);
      const date = transfer.createdAt.slice(0, 10);
      return (!query || transfer.transferId.toLocaleLowerCase('vi').includes(query))
        && directionMatch
        && (!transferStatus || transfer.status === transferStatus)
        && (!transferDateFrom || date >= transferDateFrom)
        && (!transferDateTo || date <= transferDateTo)
        && (!relatedBranchId || transfer.fromBranchId === relatedBranchId || transfer.toBranchId === relatedBranchId);
    });
  }, [transfers, transferSearch, transferDirection, transferStatus, transferDateFrom, transferDateTo, relatedBranchId, user?.branchId]);

  const metrics = useMemo(() => ({
    products: (stock ?? []).length,
    units: (stock ?? []).reduce((total, item) => total + Number(item.quantity), 0),
    low: (stock ?? []).filter((item) => item.status === 'Sắp hết hàng').length,
    pending: (transfers ?? []).filter((item) => item.status === 'Chờ duyệt').length,
  }), [stock, transfers]);
  const stockPageCount = Math.max(1, Math.ceil(filteredStock.length / PAGE_SIZE));
  const currentStockPage = Math.min(stockPage, stockPageCount - 1);
  const pageStock = filteredStock.slice(currentStockPage * PAGE_SIZE, (currentStockPage + 1) * PAGE_SIZE);
  const transferPageCount = Math.max(1, Math.ceil(filteredTransfers.length / PAGE_SIZE));
  const currentTransferPage = Math.min(transferPage, transferPageCount - 1);
  const pageTransfers = filteredTransfers.slice(currentTransferPage * PAGE_SIZE, (currentTransferPage + 1) * PAGE_SIZE);

  const resetCreateForm = () => {
    setDestinationId('');
    setFormItems([{ productId: '', quantity: 1 }]);
    setFormError(null);
  };

  const submitTransfer = async () => {
    const validItems = formItems.filter((item) => item.productId && Number.isInteger(item.quantity) && item.quantity > 0);
    if (!user?.branchId || !destinationId || !validItems.length
      || new Set(validItems.map((item) => item.productId)).size !== validItems.length
      || validItems.some((item) => Number(item.quantity) > Number(usableStock.find((stockItem) => stockItem.productId === item.productId)?.quantity ?? 0))) {
      setFormError(copy.invalidItems);
      return;
    }

    setCreating(true);
    setFormError(null);
    try {
      await inventoryApi.createTransfer(user.branchId, destinationId, validItems);
      setCreateOpen(false);
      resetCreateForm();
      retry();
    } catch (requestError) {
      setFormError(requestError instanceof ApiClientError ? requestError.message : copy.createFailed);
    } finally {
      setCreating(false);
    }
  };

  const confirmReview = async () => {
    if (!selectedTransfer || !reviewAction) return;
    setReviewing(true);
    setReviewError(null);
    try {
      await inventoryApi.reviewTransfer(
        selectedTransfer.transferId,
        reviewAction,
      );
      setReviewAction(null);
      setSelectedTransfer(null);
      retry();
    } catch (requestError) {
      setReviewError(requestError instanceof ApiClientError ? requestError.message : copy.actionFailed);
    } finally {
      setReviewing(false);
    }
  };

  const addItem = () => setFormItems((items) => [...items, { productId: '', quantity: 1 }]);
  const updateItem = (index: number, patch: Partial<TransferItemInput>) => {
    setFormItems((items) => items.map((item, current) => current === index ? { ...item, ...patch } : item));
  };
  const clearStockFilters = () => {
    setStockSearch('');
    setStockStatus('');
    setStockSort('default');
    setStockPage(0);
  };
  const clearTransferFilters = () => {
    setTransferSearch('');
    setTransferDirection('');
    setTransferStatus('');
    setTransferDateFrom('');
    setTransferDateTo('');
    setRelatedBranchId('');
    setTransferPage(0);
  };

  return (
    <div className="space-y-3">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="m-0 text-display-lg-mobile font-bold tracking-tight text-on-background sm:text-display-lg">{copy.title}</h1>
          <p className="mb-0 mt-2 max-w-2xl text-body-md text-muted">{copy.description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={retry} aria-label={copy.refresh}>
            <RefreshCw size={16} aria-hidden="true" />{copy.refresh}
          </Button>
          <Button onClick={() => { resetCreateForm(); setCreateOpen(true); }}>
            <Plus size={16} aria-hidden="true" />{copy.createTransfer}
          </Button>
        </div>
      </header>

      {error ? <ErrorState message={error} onRetry={retry} /> : isLoading ? (
        <LoadingState message={copy.loading} />
      ) : (
        <>
          <section aria-label="Chỉ số kho hàng chi nhánh" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label={copy.allProducts} value={metrics.products.toLocaleString('vi-VN')} detail={copy.productCountDetail} icon={<Package size={16} />} />
            <Metric label={copy.totalUnits} value={metrics.units.toLocaleString('vi-VN')} detail={copy.unitsDetail} icon={<Layers size={16} />} />
            <Metric label={copy.lowStock} value={metrics.low.toLocaleString('vi-VN')} detail={copy.lowStockDetail} icon={<CircleAlert size={16} />} />
            <Metric label={copy.pending} value={metrics.pending.toLocaleString('vi-VN')} detail={copy.pendingDetail} icon={<ClipboardList size={16} />} />
          </section>

          <div className="flex gap-4 border-b border-border" role="tablist" aria-label={copy.stockView}>
            <button type="button" role="tab" aria-selected={tab === 'stock'} onClick={() => setTab('stock')} className={`inline-flex items-center gap-2 border-b-2 px-1 py-3 text-body-md font-medium ${tab === 'stock' ? 'border-primary text-on-background' : 'border-transparent text-muted'}`}>
              {copy.stockTab}<span className="rounded-full border border-border bg-surface px-2 py-0.5 font-mono text-label-sm tabular-nums">{stock?.length ?? 0}</span>
            </button>
            <button type="button" role="tab" aria-selected={tab === 'transfers'} onClick={() => setTab('transfers')} className={`inline-flex items-center gap-2 border-b-2 px-1 py-3 text-body-md font-medium ${tab === 'transfers' ? 'border-primary text-on-background' : 'border-transparent text-muted'}`}>
              {copy.transfersTab}<span className="rounded-full border border-border bg-surface px-2 py-0.5 font-mono text-label-sm tabular-nums">{transfers?.length ?? 0}</span>
            </button>
          </div>

          {tab === 'stock' ? (
            <Card title={copy.stockTitle} actions={<Button variant="ghost" size="sm" onClick={clearStockFilters}>{copy.clearFilters}</Button>}>
              <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="relative grid gap-1 text-label-md text-on-surface-variant sm:col-span-1">
                  <span>{copy.searchProduct}</span>
                  <Search aria-hidden="true" className="absolute left-3 top-9 text-muted" size={16} />
                  <input aria-label={copy.searchProduct} className="min-h-10 rounded-md border border-border bg-background pl-9 pr-3 text-body-md" placeholder={copy.searchProductPlaceholder} value={stockSearch} onChange={(event) => { setStockSearch(event.currentTarget.value); setStockPage(0); }} />
                </label>
                <label className="grid gap-1 text-label-md text-on-surface-variant">
                  <span>{copy.stockStatus}</span>
                  <select aria-label={copy.stockStatus} className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md" value={stockStatus} onChange={(event) => { setStockStatus(event.currentTarget.value); setStockPage(0); }}>
                    <option value="">{copy.allStatuses}</option>
                    <option value="Bình thường">{copy.available}</option>
                    <option value="Sắp hết hàng">{copy.lowStockStatus}</option>
                    <option value="Hết hàng">{copy.outOfStock}</option>
                  </select>
                </label>
                <label className="grid gap-1 text-label-md text-on-surface-variant">
                  <span>{copy.sortBy}</span>
                  <select aria-label={copy.sortBy} className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md" value={stockSort} onChange={(event) => { setStockSort(event.currentTarget.value as StockSort); setStockPage(0); }}>
                    <option value="default">{copy.defaultSort}</option>
                    <option value="name-asc">{copy.ascending}</option>
                    <option value="name-desc">{copy.descending}</option>
                    <option value="quantity-asc">{copy.quantityAsc}</option>
                    <option value="quantity-desc">{copy.quantityDesc}</option>
                  </select>
                </label>
              </div>
              {filteredStock.length === 0 ? <EmptyState title={copy.noStock} /> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] border-collapse text-left text-body-sm">
                    <thead><tr className="border-b border-border text-label-md text-muted">
                      <th className="px-3 py-3 font-medium">{copy.productCode}</th>
                      <th className="px-3 py-3 font-medium">{copy.productName}</th>
                      <th className="px-3 py-3 text-right font-medium">{copy.unitPrice}</th>
                      <th className="px-3 py-3 text-right font-medium">{copy.quantity}</th>
                      <th className="px-3 py-3 font-medium">{copy.status}</th>
                      <th className="px-3 py-3 text-right font-medium">{copy.actions}</th>
                    </tr></thead>
                    <tbody>{pageStock.map((item) => (
                      <tr key={item.productId} className="border-b border-border last:border-0 hover:bg-surface/70">
                        <td className="px-3 py-3 font-mono">{item.productId}</td>
                        <td className="px-3 py-3"><div className="font-medium">{item.productName}</div><div className="mt-1 text-muted">{item.productType}</div></td>
                        <td className="px-3 py-3 text-right tabular-nums">{currency(item.unitPrice)}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{Number(item.quantity).toLocaleString('vi-VN')}</td>
                        <td className="px-3 py-3"><Badge tone={stockTone(item.status)}>{stockStatusLabel(item.status)}</Badge></td>
                        <td className="px-3 py-3 text-right">
                          <Button variant="ghost" size="sm" onClick={() => setStockDetail(item)} aria-label={`${copy.stockDetail} ${item.productName}`}><Eye size={16} aria-hidden="true" /></Button>
                        </td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
              <Pagination page={currentStockPage} pageCount={stockPageCount} onPageChange={setStockPage} labels={{
                navigation: 'Phân trang tồn kho',
                previous: copy.previous,
                next: copy.next,
                pageOf: copy.pageOf,
              }} />
            </Card>
          ) : (
            <Card title={copy.transferTitle} actions={<Button variant="ghost" size="sm" onClick={clearTransferFilters}>{copy.clearFilters}</Button>}>
              <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
                <label className="grid gap-1 text-label-md text-on-surface-variant">
                  <span>{copy.searchTransfer}</span>
                  <input aria-label={copy.searchTransfer} className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md" placeholder={copy.searchTransferPlaceholder} value={transferSearch} onChange={(event) => { setTransferSearch(event.currentTarget.value); setTransferPage(0); }} />
                </label>
                <label className="grid gap-1 text-label-md text-on-surface-variant">
                  <span>{copy.direction}</span>
                  <select aria-label={copy.direction} className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md" value={transferDirection} onChange={(event) => { setTransferDirection(event.currentTarget.value); setTransferPage(0); }}>
                    <option value="">{copy.allDirections}</option><option value="outgoing">{copy.outgoing}</option><option value="incoming">{copy.incoming}</option>
                  </select>
                </label>
                <label className="grid gap-1 text-label-md text-on-surface-variant">
                  <span>{copy.status}</span>
                  <select aria-label={copy.status} className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md" value={transferStatus} onChange={(event) => { setTransferStatus(event.currentTarget.value); setTransferPage(0); }}>
                    <option value="">{copy.allTransferStatus}</option><option value={copy.pendingStatus}>{copy.pendingStatus}</option><option value={copy.inTransitStatus}>{copy.inTransitStatus}</option><option value={copy.completeStatus}>{copy.completeLabel}</option><option value={copy.cancelledStatus}>{copy.cancelledLabel}</option>
                  </select>
                </label>
                <label className="grid gap-1 text-label-md text-on-surface-variant">
                  <span>{copy.fromDate}</span><input aria-label={copy.fromDate} type="date" className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md" value={transferDateFrom} onChange={(event) => { setTransferDateFrom(event.currentTarget.value); setTransferPage(0); }} />
                </label>
                <label className="grid gap-1 text-label-md text-on-surface-variant">
                  <span>{copy.toDate}</span><input aria-label={copy.toDate} type="date" className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md" value={transferDateTo} onChange={(event) => { setTransferDateTo(event.currentTarget.value); setTransferPage(0); }} />
                </label>
                <label className="grid gap-1 text-label-md text-on-surface-variant">
                  <span>{copy.relatedBranch}</span>
                  <select aria-label={copy.relatedBranch} className="min-h-10 rounded-md border border-border bg-background px-3 text-body-md" value={relatedBranchId} onChange={(event) => { setRelatedBranchId(event.currentTarget.value); setTransferPage(0); }}>
                    <option value="">{copy.allBranches}</option>
                    {(branches ?? []).filter((branch) => branch.branchId !== user?.branchId).map((branch) => (
                      <option key={branch.branchId} value={branch.branchId}>{branch.branchName}</option>
                    ))}
                  </select>
                </label>
              </div>
              {filteredTransfers.length === 0 ? <EmptyState title={copy.noTransfers} description={copy.noTransfersDescription} /> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[860px] border-collapse text-left text-body-sm">
                    <thead><tr className="border-b border-border text-label-md text-muted">
                      <th className="px-3 py-3 font-medium">{copy.transferId}</th><th className="px-3 py-3 font-medium">{copy.fromBranch}</th><th className="px-3 py-3 font-medium">{copy.toBranch}</th><th className="px-3 py-3 font-medium">{copy.createdAt}</th><th className="px-3 py-3 font-medium">{copy.requestedBy}</th><th className="px-3 py-3 font-medium">{copy.status}</th><th className="px-3 py-3 text-right font-medium">{copy.actions}</th>
                    </tr></thead>
                    <tbody>{pageTransfers.map((transfer) => (
                      <tr key={transfer.transferId} className="border-b border-border last:border-0 hover:bg-surface/70">
                        <td className="px-3 py-3 font-mono">{transfer.transferId}</td>
                        <td className="px-3 py-3">{transfer.fromBranchName}</td>
                        <td className="px-3 py-3">{transfer.toBranchName}</td>
                        <td className="px-3 py-3 whitespace-nowrap">{dateTime(transfer.createdAt)}</td>
                        <td className="px-3 py-3">{transfer.requestedBy}</td>
                        <td className="px-3 py-3"><Badge tone={transferTone(transfer.status)}>{transfer.status === copy.completeStatus ? copy.completeLabel : transfer.status === copy.cancelledStatus ? copy.cancelledLabel : transfer.status}</Badge></td>
                        <td className="px-3 py-3 text-right"><Button variant="ghost" size="sm" onClick={() => setSelectedTransfer(transfer)} aria-label={`${copy.transferDetail} ${transfer.transferId}`}><Eye size={16} aria-hidden="true" /></Button></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
              <Pagination page={currentTransferPage} pageCount={transferPageCount} onPageChange={setTransferPage} labels={{
                navigation: 'Phân trang phiếu chuyển kho',
                previous: copy.previous,
                next: copy.next,
                pageOf: copy.pageOf,
              }} />
            </Card>
          )}
        </>
      )}

      <Drawer open={stockDetail !== null} title={copy.stockDetail} onClose={() => setStockDetail(null)}>
        {stockDetail && (
          <dl className="grid grid-cols-2 gap-4 text-body-sm">
            <div className="col-span-2"><dt className="text-muted">{copy.productName}</dt><dd className="mb-0 mt-1 text-title-md font-semibold">{stockDetail.productName}</dd></div>
            <div><dt className="text-muted">{copy.productCode}</dt><dd className="mb-0 mt-1 font-mono">{stockDetail.productId}</dd></div>
            <div><dt className="text-muted">{copy.productType}</dt><dd className="mb-0 mt-1">{stockDetail.productType}</dd></div>
            <div><dt className="text-muted">{copy.unitPrice}</dt><dd className="mb-0 mt-1 tabular-nums">{currency(stockDetail.unitPrice)}</dd></div>
            <div><dt className="text-muted">{copy.quantity}</dt><dd className="mb-0 mt-1 tabular-nums">{stockDetail.quantity}</dd></div>
            <div><dt className="text-muted">{copy.warningThreshold}</dt><dd className="mb-0 mt-1 tabular-nums">{stockDetail.warningThreshold}</dd></div>
            <div><dt className="text-muted">{copy.status}</dt><dd className="mb-0 mt-1"><Badge tone={stockTone(stockDetail.status)}>{stockDetail.status}</Badge></dd></div>
          </dl>
        )}
      </Drawer>

      <Drawer open={selectedTransfer !== null} title={copy.transferDetail} onClose={() => setSelectedTransfer(null)}>
        {selectedTransfer && (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div><p className="m-0 font-mono text-body-sm text-muted">{selectedTransfer.transferId}</p><p className="mb-0 mt-2 text-body-sm">{dateTime(selectedTransfer.createdAt)}</p></div>
              <Badge tone={transferTone(selectedTransfer.status)}>{selectedTransfer.status}</Badge>
            </div>
            <dl className="grid grid-cols-2 gap-3 rounded-md bg-surface p-4 text-body-sm">
              <div><dt className="text-muted">{copy.fromBranch}</dt><dd className="mb-0 mt-1 font-medium">{selectedTransfer.fromBranchName}</dd></div>
              <div><dt className="text-muted">{copy.toBranch}</dt><dd className="mb-0 mt-1 font-medium">{selectedTransfer.toBranchName}</dd></div>
              <div className="col-span-2"><dt className="text-muted">{copy.requestedBy}</dt><dd className="mb-0 mt-1 font-medium">{selectedTransfer.requestedBy}</dd></div>
            </dl>
            <section><h3 className="mb-3 mt-0 text-title-md font-semibold">{copy.transferItems}</h3>
              <div className="space-y-2">{selectedTransfer.items.map((item) => (
                <div key={item.productId} className="flex items-center justify-between gap-4 rounded-md border border-border p-3 text-body-sm">
                  <div><p className="m-0 font-medium">{item.productName}</p><p className="mb-0 mt-1 font-mono text-muted">{item.productId}</p></div><span className="tabular-nums">× {item.quantity}</span>
                </div>
              ))}</div>
            </section>
            {reviewError && <p role="alert" className="m-0 text-body-sm text-destructive">{reviewError}</p>}
            {selectedTransfer.status === 'Chờ duyệt' && (
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" onClick={() => { setReviewAction('APPROVE'); setReviewError(null); }}><ArrowDownToLine size={16} aria-hidden="true" />{copy.approve}</Button>
                <Button variant="danger" onClick={() => { setReviewAction('REJECT'); setReviewError(null); }}><ArrowUpFromLine size={16} aria-hidden="true" />{copy.reject}</Button>
              </div>
            )}
          </div>
        )}
      </Drawer>

      <Drawer open={createOpen} title={copy.createTitle} onClose={() => { if (!creating) { setCreateOpen(false); resetCreateForm(); } }}>
        <div className="space-y-5">
          <label className="grid gap-2 text-label-lg">
            <span>{copy.destination}</span>
            <select aria-label={copy.destination} className="min-h-11 rounded-md border border-border bg-background px-3 text-body-md" value={destinationId} onChange={(event) => setDestinationId(event.currentTarget.value)}>
              <option value="">{copy.chooseBranch}</option>
              {(branches ?? []).filter((branch) => branch.branchId !== user?.branchId).map((branch) => (
                <option key={branch.branchId} value={branch.branchId}>{branch.branchName} · {branch.address}</option>
              ))}
            </select>
          </label>
          <section>
            <div className="mb-3 flex items-center justify-between gap-3"><h3 className="m-0 text-title-md font-semibold">{copy.transferItems}</h3><Button variant="outline" size="sm" onClick={addItem}><Plus size={15} aria-hidden="true" />{copy.addItem}</Button></div>
            {usableStock.length === 0 ? <p className="rounded-md bg-surface p-3 text-body-sm text-muted">{copy.noProducts}</p> : (
              <div className="space-y-3">
                {formItems.map((item, index) => {
                  const selectedIds = formItems.filter((_, itemIndex) => itemIndex !== index).map((entry) => entry.productId);
                  const product = usableStock.find((entry) => entry.productId === item.productId);
                  return (
                    <div key={`transfer-item-${index}`} className="grid grid-cols-1 gap-3 rounded-md border border-border p-3 sm:grid-cols-[1fr_120px_auto]">
                      <label className="grid gap-1 text-label-md text-on-surface-variant">
                        <span>{copy.chooseProduct}</span>
                        <select aria-label={`${copy.chooseProduct} ${index + 1}`} className="min-h-10 rounded-md border border-border bg-background px-2 text-body-sm" value={item.productId} onChange={(event) => updateItem(index, { productId: event.currentTarget.value })}>
                          <option value="">{copy.chooseProductOption}</option>
                          {usableStock.filter((stockItem) => !selectedIds.includes(stockItem.productId)).map((stockItem) => (
                            <option key={stockItem.productId} value={stockItem.productId}>{stockItem.productName} · {stockItem.quantity} {copy.availableQuantity.toLocaleLowerCase('vi')}</option>
                          ))}
                        </select>
                      </label>
                      <label className="grid gap-1 text-label-md text-on-surface-variant">
                        <span>{copy.transferQuantity}</span>
                        <input aria-label={`${copy.transferQuantity} ${index + 1}`} className="min-h-10 rounded-md border border-border bg-background px-2 text-body-sm" type="number" min={1} max={product?.quantity ?? 1} value={item.quantity} onChange={(event) => updateItem(index, { quantity: Number(event.currentTarget.value) })} />
                        {product && <span className="text-label-md text-muted">{copy.availableQuantity}: {product.quantity}</span>}
                      </label>
                      <button type="button" aria-label={`${copy.removeItem} ${index + 1}`} disabled={formItems.length === 1} onClick={() => setFormItems((items) => items.filter((_, itemIndex) => itemIndex !== index))} className="self-center rounded p-2 text-muted hover:bg-surface disabled:opacity-40"><X size={16} /></button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
          {formError && <p role="alert" className="m-0 text-body-sm text-destructive">{formError}</p>}
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="outline" onClick={() => { setCreateOpen(false); resetCreateForm(); }} disabled={creating}>{copy.cancel}</Button>
            <Button onClick={submitTransfer} loading={creating} loadingLabel={copy.creating} disabled={!usableStock.length}>{copy.submitTransfer}</Button>
          </div>
        </div>
      </Drawer>

      <Modal open={reviewAction !== null} title={copy.confirmAction} onClose={() => { if (!reviewing) setReviewAction(null); }}>
        <div className="space-y-4">
          <p className="m-0 text-body-md text-muted">
            {reviewAction === 'APPROVE' ? copy.approvePrompt(selectedTransfer?.transferId ?? '') : copy.rejectPrompt(selectedTransfer?.transferId ?? '')}
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={reviewing} onClick={() => setReviewAction(null)}>{copy.cancel}</Button>
            <Button variant={reviewAction === 'REJECT' ? 'danger' : 'primary'} loading={reviewing} loadingLabel={copy.processing} onClick={confirmReview}>{copy.confirm}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
