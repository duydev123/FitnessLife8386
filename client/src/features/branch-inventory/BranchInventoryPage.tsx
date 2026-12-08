import { useState } from 'react';
import {
  AlertTriangle,
  Box,
  ClipboardList,
  Layers,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  Drawer,
  ErrorState,
  FormField,
  type TableColumn,
} from '../../components/ui';
import { formatDateTimeVn, formatVnd } from '../branch-overview/utils/formatters';
import { CreateTransferModal } from './components/CreateTransferModal';
import { BranchInventoryProvider } from './context/BranchInventoryContext';
import { useBranchInventory } from './context/branchInventoryContextInstance';
import type { BranchStockItem, StockTransfer } from './types';

function BranchInventoryContent() {
  const {
    activeTab,
    setActiveTab,
    summary,
    summaryLoading,
    summaryError,
    stock,
    stockLoading,
    stockError,
    search,
    stockStatus,
    sort,
    stockPage,
    pageSize,
    setSearch,
    setStockStatus,
    setSort,
    setStockPage,
    resetStockFilters,
    transfers,
    transfersLoading,
    transfersError,
    transferStatus,
    transferPage,
    setTransferStatus,
    setTransferPage,
    selectedStockItem,
    setSelectedStockItem,
    selectedTransfer,
    setSelectedTransfer,
    setCreateModalOpen,
    actionLoading,
    actionError,
    clearActionError,
    updateThreshold,
    dispatchTransfer,
    receiveTransfer,
    cancelTransfer,
    refreshAll,
  } = useBranchInventory();

  const [thresholdInput, setThresholdInput] = useState<string>('');
  const [returnedToSource, setReturnedToSource] = useState<boolean>(true);

  const openStockDrawer = (item: BranchStockItem) => {
    clearActionError();
    setThresholdInput(String(item.warningThreshold));
    setSelectedStockItem(item);
  };

  const stockColumns: readonly TableColumn<BranchStockItem>[] = [
    {
      key: 'productId',
      header: 'Mã sản phẩm',
      render: (row) => <span className="mono" style={{ fontSize: '0.8125rem' }}>{row.productId}</span>,
    },
    {
      key: 'productName',
      header: 'Tên sản phẩm',
      render: (row) => <span style={{ fontWeight: 600 }}>{row.productName}</span>,
    },
    {
      key: 'unitPrice',
      header: 'Đơn giá',
      align: 'right',
      render: (row) => (
        <span className="tabular-nums" style={{ color: 'var(--fl-text-secondary)' }}>
          {formatVnd(row.unitPrice)}
        </span>
      ),
    },
    {
      key: 'stockQty',
      header: 'Số lượng tồn',
      align: 'right',
      render: (row) => <span className="tabular-nums" style={{ fontWeight: 600 }}>{row.stockQty}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => {
        if (row.status === 'Hết hàng') return <Badge tone="danger">Hết hàng</Badge>;
        if (row.status === 'Sắp hết hàng') return <Badge tone="warning">Sắp hết hàng</Badge>;
        return <Badge tone="success">Còn hàng</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (row) => (
        <Button variant="outline" size="sm" onClick={() => openStockDrawer(row)}>
          Chi tiết
        </Button>
      ),
    },
  ];

  const transferColumns: readonly TableColumn<StockTransfer>[] = [
    {
      key: 'transferId',
      header: 'Mã phiếu',
      render: (row) => <span className="mono" style={{ fontSize: '0.8125rem' }}>{row.transferId}</span>,
    },
    {
      key: 'route',
      header: 'Điều chuyển',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>
            {row.fromBranchName} → {row.toBranchName}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
            {row.direction === 'outgoing' ? 'Xuất đi' : 'Nhập về'} · NV: {row.staffName}
          </div>
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Ngày lập',
      render: (row) => <span className="tabular-nums">{formatDateTimeVn(row.createdAt)}</span>,
    },
    {
      key: 'totalQuantity',
      header: 'Tổng SL',
      align: 'right',
      render: (row) => <span className="tabular-nums" style={{ fontWeight: 600 }}>{row.totalQuantity}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => {
        if (row.status === 'Hoàn thành') return <Badge tone="success">Hoàn thành</Badge>;
        if (row.status === 'Đang chuyển') return <Badge tone="info">Đang chuyển</Badge>;
        if (row.status === 'Chờ duyệt') return <Badge tone="warning">Chờ duyệt</Badge>;
        return <Badge tone="danger">Hủy</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (row) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            clearActionError();
            setSelectedTransfer(row);
          }}
        >
          Chi tiết
        </Button>
      ),
    },
  ];

  const stockRows = stock?.items ?? [];
  const stockTotal = stock?.total ?? 0;
  const stockTotalPages = stock?.totalPages ?? 1;
  const stockStart = stockTotal === 0 ? 0 : (stockPage - 1) * pageSize + 1;
  const stockEnd = Math.min(stockTotal, stockPage * pageSize);

  const transferRows = transfers?.items ?? [];
  const transferTotal = transfers?.total ?? 0;
  const transferTotalPages = transfers?.totalPages ?? 1;
  const transferStart = transferTotal === 0 ? 0 : (transferPage - 1) * pageSize + 1;
  const transferEnd = Math.min(transferTotal, transferPage * pageSize);

  const inputStyle = {
    padding: '7px 10px',
    borderRadius: 'var(--fl-radius-md)',
    border: '1px solid var(--fl-border)',
    backgroundColor: 'var(--fl-bg-surface)',
    fontSize: '0.8125rem',
    color: 'var(--fl-text-primary)',
    width: '100%',
  } as const;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
            Kho hàng & chuyển kho
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: 'var(--fl-text-muted)' }}>
            Theo dõi tồn kho và điều phối hàng hóa giữa các chi nhánh.
          </p>
        </div>

        <Button
          variant="primary"
          style={{ backgroundColor: '#18181b' }}
          onClick={() => {
            clearActionError();
            setCreateModalOpen(true);
          }}
        >
          <Plus size={15} />
          Lập phiếu chuyển kho
        </Button>
      </div>

      {summaryError && <ErrorState message={summaryError} onRetry={refreshAll} />}

      {/* 4 KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px' }}>
        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Mặt hàng trong kho</span>
            <Box size={16} color="var(--fl-text-muted)" />
          </div>
          <div className="tabular-nums" style={{ margin: '8px 0 4px', fontSize: '1.5rem', fontWeight: 700 }}>
            {summaryLoading && !summary ? '—' : (summary?.skuCount ?? 0).toLocaleString('vi-VN')}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Đang quản lý tại chi nhánh</div>
        </Card>

        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Tổng số lượng tồn</span>
            <Layers size={16} color="var(--fl-text-muted)" />
          </div>
          <div className="tabular-nums" style={{ margin: '8px 0 4px', fontSize: '1.5rem', fontWeight: 700 }}>
            {summaryLoading && !summary ? '—' : (summary?.totalStockUnits ?? 0).toLocaleString('vi-VN')}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Đơn vị sản phẩm khả dụng</div>
        </Card>

        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Sắp hết hàng</span>
            <AlertTriangle size={16} color="var(--fl-warning)" />
          </div>
          <div className="tabular-nums" style={{ margin: '8px 0 4px', fontSize: '1.5rem', fontWeight: 700 }}>
            {summaryLoading && !summary ? '—' : (summary?.lowStockCount ?? 0).toLocaleString('vi-VN')}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Theo ngưỡng cảnh báo cấu hình</div>
        </Card>

        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Phiếu chờ duyệt</span>
            <ClipboardList size={16} color="var(--fl-text-muted)" />
          </div>
          <div className="tabular-nums" style={{ margin: '8px 0 4px', fontSize: '1.5rem', fontWeight: 700 }}>
            {summaryLoading && !summary ? '—' : (summary?.pendingTransfersCount ?? 0).toLocaleString('vi-VN')}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Liên quan đến chi nhánh</div>
        </Card>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '20px', borderBottom: '1px solid var(--fl-border)' }}>
        <button
          type="button"
          onClick={() => setActiveTab('stock')}
          style={{
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'stock' ? '2px solid #18181b' : '2px solid transparent',
            padding: '10px 4px',
            fontSize: '0.875rem',
            fontWeight: activeTab === 'stock' ? 600 : 500,
            color: activeTab === 'stock' ? 'var(--fl-text-primary)' : 'var(--fl-text-muted)',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          Tồn kho <Badge tone="neutral">{summary?.skuCount ?? stockTotal}</Badge>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('transfers')}
          style={{
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'transfers' ? '2px solid #18181b' : '2px solid transparent',
            padding: '10px 4px',
            fontSize: '0.875rem',
            fontWeight: activeTab === 'transfers' ? 600 : 500,
            color: activeTab === 'transfers' ? 'var(--fl-text-primary)' : 'var(--fl-text-muted)',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          Phiếu chuyển kho <Badge tone="neutral">{summary?.totalTransfersCount ?? transferTotal}</Badge>
        </button>
      </div>

      {activeTab === 'stock' ? (
        <>
          {/* Stock Filters */}
          <Card style={{ padding: '16px 20px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: '12px', alignItems: 'end' }}>
              <div>
                <label htmlFor="stock-search" style={{ display: 'block', fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginBottom: '4px' }}>
                  Tìm kiếm sản phẩm
                </label>
                <div style={{ position: 'relative' }}>
                  <Search size={14} color="var(--fl-text-muted)" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    id="stock-search"
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Nhập mã sản phẩm hoặc tên sản phẩm..."
                    style={{ ...inputStyle, paddingLeft: '32px' }}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="stock-status" style={{ display: 'block', fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginBottom: '4px' }}>
                  Trạng thái tồn kho
                </label>
                <select id="stock-status" value={stockStatus} onChange={(e) => setStockStatus(e.target.value)} style={inputStyle}>
                  <option value="all">Tất cả trạng thái</option>
                  <option value="Bình thường">Còn hàng</option>
                  <option value="Sắp hết hàng">Sắp hết hàng</option>
                  <option value="Hết hàng">Hết hàng</option>
                </select>
              </div>

              <div>
                <label htmlFor="stock-sort" style={{ display: 'block', fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginBottom: '4px' }}>
                  Sắp xếp theo
                </label>
                <select id="stock-sort" value={sort} onChange={(e) => setSort(e.target.value)} style={inputStyle}>
                  <option value="default">Mặc định</option>
                  <option value="stock_asc">Tồn kho thấp → cao</option>
                  <option value="stock_desc">Tồn kho cao → thấp</option>
                  <option value="price_asc">Đơn giá thấp → cao</option>
                  <option value="price_desc">Đơn giá cao → thấp</option>
                </select>
              </div>

              <Button variant="outline" size="sm" onClick={resetStockFilters}>
                Xóa bộ lọc
              </Button>
            </div>
          </Card>

          {/* Stock Table */}
          <Card>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Danh mục tồn kho chi nhánh</h2>
                <Badge tone="neutral">{stockTotal}</Badge>
              </div>
              <Button variant="outline" size="sm" onClick={refreshAll} disabled={stockLoading}>
                <RefreshCw size={14} />
                Làm mới
              </Button>
            </div>

            {stockError ? (
              <ErrorState message={stockError} onRetry={refreshAll} />
            ) : (
              <DataTable
                columns={stockColumns}
                rows={stockRows}
                rowKey={(r) => r.productId}
                loading={stockLoading && stockRows.length === 0}
                emptyMessage="Không có mặt hàng phù hợp."
              />
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: '14px',
                paddingTop: '12px',
                borderTop: '1px solid var(--fl-border)',
                fontSize: '0.8125rem',
                color: 'var(--fl-text-muted)',
              }}
            >
              <span className="tabular-nums">
                Hiển thị {stockStart}–{stockEnd} / {stockTotal} mặt hàng
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Button variant="outline" size="sm" disabled={stockPage <= 1 || stockLoading} onClick={() => setStockPage(stockPage - 1)}>
                  Trước
                </Button>
                <span className="tabular-nums">
                  Trang {stockPage} / {stockTotalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={stockPage >= stockTotalPages || stockLoading}
                  onClick={() => setStockPage(stockPage + 1)}
                >
                  Sau
                </Button>
              </div>
            </div>
          </Card>
        </>
      ) : (
        /* Transfers Tab */
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Danh sách phiếu chuyển kho</h2>
              <Badge tone="neutral">{transferTotal}</Badge>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <select
                value={transferStatus}
                onChange={(e) => setTransferStatus(e.target.value)}
                aria-label="Lọc trạng thái phiếu chuyển kho"
                style={{ ...inputStyle, width: '180px' }}
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="Chờ duyệt">Chờ duyệt</option>
                <option value="Đang chuyển">Đang chuyển</option>
                <option value="Hoàn thành">Hoàn thành</option>
                <option value="Hủy">Hủy</option>
              </select>
              <Button variant="outline" size="sm" onClick={refreshAll} disabled={transfersLoading}>
                <RefreshCw size={14} />
                Làm mới
              </Button>
            </div>
          </div>

          {transfersError ? (
            <ErrorState message={transfersError} onRetry={refreshAll} />
          ) : (
            <DataTable
              columns={transferColumns}
              rows={transferRows}
              rowKey={(r) => r.transferId}
              loading={transfersLoading && transferRows.length === 0}
              emptyMessage="Chưa có phiếu chuyển kho nào."
            />
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: '14px',
              paddingTop: '12px',
              borderTop: '1px solid var(--fl-border)',
              fontSize: '0.8125rem',
              color: 'var(--fl-text-muted)',
            }}
          >
            <span className="tabular-nums">
              Hiển thị {transferStart}–{transferEnd} / {transferTotal} phiếu
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Button variant="outline" size="sm" disabled={transferPage <= 1 || transfersLoading} onClick={() => setTransferPage(transferPage - 1)}>
                Trước
              </Button>
              <span className="tabular-nums">
                Trang {transferPage} / {transferTotalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={transferPage >= transferTotalPages || transfersLoading}
                onClick={() => setTransferPage(transferPage + 1)}
              >
                Sau
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Stock Detail & Threshold Drawer */}
      <Drawer
        open={Boolean(selectedStockItem)}
        title={selectedStockItem ? `Tồn kho: ${selectedStockItem.productName}` : 'Chi tiết sản phẩm'}
        onClose={() => setSelectedStockItem(null)}
      >
        {selectedStockItem && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '0.875rem' }}>
            {actionError && <ErrorState message={actionError} />}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Mã sản phẩm</div>
                <div className="mono" style={{ fontWeight: 600 }}>{selectedStockItem.productId}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Loại sản phẩm</div>
                <div style={{ fontWeight: 500 }}>{selectedStockItem.productType}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Đơn giá niêm yết</div>
                <div className="tabular-nums" style={{ fontWeight: 600 }}>{formatVnd(selectedStockItem.unitPrice)}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Số lượng tồn hiện tại</div>
                <div className="tabular-nums" style={{ fontWeight: 700, fontSize: '1.125rem' }}>{selectedStockItem.stockQty}</div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--fl-border)', paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <FormField
                label="Ngưỡng cảnh báo sắp hết hàng"
                htmlFor="threshold-input"
                hint="Gọi thủ tục sp_cap_nhat_nguong_canh_bao_ton_kho (không làm thay đổi số lượng tồn)."
              >
                <input
                  id="threshold-input"
                  type="number"
                  min={0}
                  value={thresholdInput}
                  onChange={(e) => setThresholdInput(e.target.value)}
                  style={inputStyle}
                />
              </FormField>
              <Button
                variant="primary"
                loading={actionLoading}
                onClick={async () => {
                  const val = Number.parseInt(thresholdInput, 10);
                  if (!Number.isFinite(val) || val < 0) return;
                  const ok = await updateThreshold(selectedStockItem.productId, val);
                  if (ok) setSelectedStockItem(null);
                }}
              >
                Lưu ngưỡng cảnh báo
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Transfer Detail Drawer */}
      <Drawer
        open={Boolean(selectedTransfer)}
        title={selectedTransfer ? `Phiếu chuyển kho ${selectedTransfer.transferId}` : 'Chi tiết phiếu'}
        onClose={() => setSelectedTransfer(null)}
      >
        {selectedTransfer && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '0.875rem' }}>
            {actionError && <ErrorState message={actionError} />}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Chi nhánh xuất</div>
                <div style={{ fontWeight: 600 }}>{selectedTransfer.fromBranchName}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Chi nhánh nhận</div>
                <div style={{ fontWeight: 600 }}>{selectedTransfer.toBranchName}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Ngày lập</div>
                <div>{formatDateTimeVn(selectedTransfer.createdAt)}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Trạng thái</div>
                <Badge tone="neutral">{selectedTransfer.status}</Badge>
              </div>
            </div>

            <div>
              <h4 style={{ margin: '0 0 8px', fontSize: '0.875rem', fontWeight: 600 }}>
                Chi tiết sản phẩm ({selectedTransfer.items.length})
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {selectedTransfer.items.map((item) => (
                  <div
                    key={item.detailId}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      border: '1px solid var(--fl-border)',
                      borderRadius: 'var(--fl-radius-sm)',
                    }}
                  >
                    <span>
                      <strong>{item.productName}</strong> ({item.productId})
                    </span>
                    <span className="tabular-nums" style={{ fontWeight: 600 }}>
                      SL: {item.quantity}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Workflow Actions */}
            {selectedTransfer.status === 'Chờ duyệt' && (
              <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid var(--fl-border)', paddingTop: '14px' }}>
                {selectedTransfer.direction === 'outgoing' && (
                  <Button
                    variant="primary"
                    loading={actionLoading}
                    onClick={() => void dispatchTransfer(selectedTransfer.transferId)}
                    style={{ flex: 1 }}
                  >
                    Xác nhận xuất kho
                  </Button>
                )}
                <Button
                  variant="danger"
                  loading={actionLoading}
                  onClick={() => void cancelTransfer(selectedTransfer.transferId, false)}
                >
                  Hủy phiếu
                </Button>
              </div>
            )}

            {selectedTransfer.status === 'Đang chuyển' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid var(--fl-border)', paddingTop: '14px' }}>
                {selectedTransfer.direction === 'incoming' && (
                  <Button
                    variant="primary"
                    loading={actionLoading}
                    onClick={() => void receiveTransfer(selectedTransfer.transferId)}
                  >
                    Xác nhận đã nhận hàng (Cộng kho)
                  </Button>
                )}
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8125rem' }}>
                  <input
                    type="checkbox"
                    checked={returnedToSource}
                    onChange={(e) => setReturnedToSource(e.target.checked)}
                  />
                  Hàng đã hoàn về kho xuất (bắt buộc khi hủy phiếu đang chuyển)
                </label>
                <Button
                  variant="danger"
                  loading={actionLoading}
                  disabled={!returnedToSource}
                  onClick={() => void cancelTransfer(selectedTransfer.transferId, returnedToSource)}
                >
                  Hủy phiếu đang chuyển
                </Button>
              </div>
            )}
          </div>
        )}
      </Drawer>

      <CreateTransferModal />
    </div>
  );
}

export function BranchInventoryPage() {
  return (
    <BranchInventoryProvider>
      <BranchInventoryContent />
    </BranchInventoryProvider>
  );
}
