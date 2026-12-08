import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  RefreshCw,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  ErrorState,
  type TableColumn,
} from '../../components/ui';
import { formatDateTimeVn, formatVnd } from '../branch-overview/utils/formatters';
import { InvoiceDetailDrawer } from './components/InvoiceDetailDrawer';
import { BranchInvoicesProvider } from './context/BranchInvoicesContext';
import { useBranchInvoices } from './context/branchInvoicesContextInstance';
import type { InvoiceListItem } from './types';

function formatIsoToVnDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

function BranchInvoicesContent() {
  const {
    data,
    loading,
    error,
    search,
    from,
    to,
    status,
    channel,
    paymentMethod,
    page,
    pageSize,
    setSearch,
    setFrom,
    setTo,
    setStatus,
    setChannel,
    setPaymentMethod,
    setPage,
    resetFilters,
    refresh,
    openDetail,
  } = useBranchInvoices();

  const kpis = data?.kpis;
  const periodLabel = `${formatIsoToVnDate(from)} – ${formatIsoToVnDate(to)}`;

  const columns: readonly TableColumn<InvoiceListItem>[] = [
    {
      key: 'invoiceId',
      header: 'Mã hóa đơn',
      render: (row) => (
        <span className="mono" style={{ fontSize: '0.8125rem', fontWeight: 500 }}>
          {row.invoiceId}
        </span>
      ),
    },
    {
      key: 'member',
      header: 'Hội viên',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--fl-text-primary)' }}>{row.memberName}</div>
          <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
            {row.memberId} · {row.memberTier}
          </div>
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Ngày lập',
      render: (row) => (
        <span className="tabular-nums" style={{ color: 'var(--fl-text-secondary)' }}>
          {formatDateTimeVn(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'channel',
      header: 'Kênh lập',
      render: (row) => (
        <span style={{ color: 'var(--fl-text-secondary)' }}>
          {row.channel === 'Offline' ? 'Tại quầy' : 'Online'}
        </span>
      ),
    },
    {
      key: 'finalAmount',
      header: 'Thành tiền',
      align: 'right',
      render: (row) => (
        <span className="tabular-nums" style={{ fontWeight: 600, color: 'var(--fl-text-primary)' }}>
          {formatVnd(row.finalAmount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => {
        if (row.status === 'Đã thanh toán') return <Badge tone="success">Đã thanh toán</Badge>;
        if (row.status === 'Chưa thanh toán') return <Badge tone="warning">Chờ thanh toán</Badge>;
        return <Badge tone="danger">Đã hủy</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (row) => (
        <Button variant="outline" size="sm" onClick={() => openDetail(row.invoiceId)}>
          Chi tiết
        </Button>
      ),
    },
  ];

  const rows = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const startRecord = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRecord = Math.min(total, page * pageSize);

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
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
            Quản lý hóa đơn
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: 'var(--fl-text-muted)' }}>
            Tra cứu, xem chi tiết và quản lý hóa đơn tại chi nhánh.
          </p>
        </div>

        <span
          className="tabular-nums"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: 'var(--fl-radius-full)',
            border: '1px solid var(--fl-border)',
            backgroundColor: 'var(--fl-bg-surface)',
            fontSize: '0.8125rem',
            fontWeight: 500,
            color: 'var(--fl-text-secondary)',
          }}
        >
          <Calendar size={14} />
          Kỳ báo cáo: {periodLabel}
        </span>
      </div>

      {/* 4 KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '16px',
        }}
      >
        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Tổng hóa đơn</span>
            <FileText size={16} color="var(--fl-text-muted)" />
          </div>
          <div className="tabular-nums" style={{ margin: '8px 0 4px', fontSize: '1.5rem', fontWeight: 700 }}>
            {loading && !kpis ? '—' : (kpis?.total ?? 0).toLocaleString('vi-VN')}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>{periodLabel} · Tại chi nhánh</div>
        </Card>

        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Đã thanh toán</span>
            <CheckCircle2 size={16} color="var(--fl-success)" />
          </div>
          <div className="tabular-nums" style={{ margin: '8px 0 4px', fontSize: '1.5rem', fontWeight: 700 }}>
            {loading && !kpis ? '—' : (kpis?.paid ?? 0).toLocaleString('vi-VN')}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>{periodLabel} · Hợp lệ</div>
        </Card>

        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Chờ thanh toán</span>
            <Clock size={16} color="var(--fl-warning)" />
          </div>
          <div className="tabular-nums" style={{ margin: '8px 0 4px', fontSize: '1.5rem', fontWeight: 700 }}>
            {loading && !kpis ? '—' : (kpis?.unpaid ?? 0).toLocaleString('vi-VN')}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>{periodLabel} · Đang xử lý</div>
        </Card>

        <Card style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--fl-text-secondary)' }}>
            <span>Đã hủy</span>
            <XCircle size={16} color="var(--fl-danger)" />
          </div>
          <div className="tabular-nums" style={{ margin: '8px 0 4px', fontSize: '1.5rem', fontWeight: 700 }}>
            {loading && !kpis ? '—' : (kpis?.cancelled ?? 0).toLocaleString('vi-VN')}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>{periodLabel} · Đã lưu vết</div>
        </Card>
      </div>

      {/* Filter Bar Card */}
      <Card style={{ padding: '16px 20px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '12px',
          }}
        >
          <div style={{ gridColumn: 'span 2', minWidth: '220px' }}>
            <label htmlFor="inv-search" style={{ display: 'block', fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginBottom: '4px' }}>
              Tìm kiếm hóa đơn
            </label>
            <div style={{ position: 'relative' }}>
              <Search
                size={14}
                color="var(--fl-text-muted)"
                style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                id="inv-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Mã hóa đơn, mã hội viên, tên hoặc SĐT..."
                style={{ ...inputStyle, paddingLeft: '32px' }}
              />
            </div>
          </div>

          <div>
            <label htmlFor="inv-from" style={{ display: 'block', fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginBottom: '4px' }}>
              Từ ngày
            </label>
            <input id="inv-from" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} style={inputStyle} />
          </div>

          <div>
            <label htmlFor="inv-to" style={{ display: 'block', fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginBottom: '4px' }}>
              Đến ngày
            </label>
            <input id="inv-to" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} style={inputStyle} />
          </div>

          <div>
            <label htmlFor="inv-status" style={{ display: 'block', fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginBottom: '4px' }}>
              Trạng thái
            </label>
            <select id="inv-status" value={status} onChange={(e) => setStatus(e.target.value)} style={inputStyle}>
              <option value="all">Tất cả trạng thái</option>
              <option value="Đã thanh toán">Đã thanh toán</option>
              <option value="Chưa thanh toán">Chờ thanh toán</option>
              <option value="Đã hủy">Đã hủy</option>
            </select>
          </div>

          <div>
            <label htmlFor="inv-channel" style={{ display: 'block', fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginBottom: '4px' }}>
              Kênh lập
            </label>
            <select id="inv-channel" value={channel} onChange={(e) => setChannel(e.target.value)} style={inputStyle}>
              <option value="all">Tất cả kênh</option>
              <option value="Offline">Tại quầy</option>
              <option value="Online">Online</option>
            </select>
          </div>

          <div>
            <label htmlFor="inv-method" style={{ display: 'block', fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginBottom: '4px' }}>
              Phương thức thanh toán
            </label>
            <select id="inv-method" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} style={inputStyle}>
              <option value="all">Tất cả phương thức</option>
              <option value="Tiền mặt">Tiền mặt</option>
              <option value="VNPay">VNPay</option>
              <option value="Thẻ">Thẻ</option>
            </select>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginTop: '12px',
            paddingTop: '12px',
            borderTop: '1px solid var(--fl-border)',
            fontSize: '0.75rem',
            color: 'var(--fl-text-muted)',
            flexWrap: 'wrap',
          }}
        >
          <span>
            Hiển thị hóa đơn thuộc chi nhánh <strong>{data?.branchName ?? 'hiện tại'}</strong>. Số tiền và chiết khấu được hệ thống tính toán tự động.
          </span>
          <Button variant="outline" size="sm" onClick={resetFilters}>
            <RotateCcw size={13} />
            Xóa bộ lọc
          </Button>
        </div>
      </Card>

      {/* Invoices Table Card */}
      <Card>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Danh sách hóa đơn</h2>
            <Badge tone="neutral">{total}</Badge>
          </div>
          <Button variant="outline" size="sm" onClick={refresh} disabled={loading}>
            <RefreshCw size={14} />
            Tải lại
          </Button>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(row) => row.invoiceId}
            loading={loading && rows.length === 0}
            emptyMessage="Không tìm thấy hóa đơn phù hợp."
          />
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginTop: '14px',
            paddingTop: '12px',
            borderTop: '1px solid var(--fl-border)',
            fontSize: '0.8125rem',
            color: 'var(--fl-text-muted)',
            flexWrap: 'wrap',
          }}
        >
          <span className="tabular-nums">
            Hiển thị {startRecord}–{endRecord} / {total} hóa đơn
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Button variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>
              Trước
            </Button>
            <span className="tabular-nums">
              Trang {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || loading}
              onClick={() => setPage(page + 1)}
            >
              Sau
            </Button>
          </div>
        </div>
      </Card>

      <InvoiceDetailDrawer />
    </div>
  );
}

export function BranchInvoicesPage() {
  return (
    <BranchInvoicesProvider>
      <BranchInvoicesContent />
    </BranchInvoicesProvider>
  );
}
