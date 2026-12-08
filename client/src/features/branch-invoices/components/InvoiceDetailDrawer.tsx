import { useState } from 'react';
import { Printer } from 'lucide-react';
import { Badge, Button, Drawer, ErrorState, FormField, LoadingState } from '../../../components/ui';
import { formatDateTimeVn, formatVnd } from '../../branch-overview/utils/formatters';
import { useBranchInvoices } from '../context/branchInvoicesContextInstance';
import type { PaymentMethod } from '../types';

export function InvoiceDetailDrawer() {
  const {
    selectedInvoiceId,
    detail,
    detailLoading,
    detailError,
    actionLoading,
    actionError,
    closeDetail,
    payInvoice,
    cancelInvoice,
  } = useBranchInvoices();

  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [restockProducts, setRestockProducts] = useState(true);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Tiền mặt');

  const handleClose = () => {
    setShowCancelForm(false);
    setCancelReason('');
    closeDetail();
  };

  const handleCancelSubmit = async () => {
    if (!detail || cancelReason.trim().length < 3) return;
    const ok = await cancelInvoice(detail.invoiceId, cancelReason.trim(), restockProducts);
    if (ok) {
      setShowCancelForm(false);
      setCancelReason('');
    }
  };

  const handlePrintInvoice = () => {
    if (!detail) return;
    const printWin = window.open('', '_blank', 'width=720,height=840');
    if (!printWin) {
      window.print();
      return;
    }
    const serviceRows = detail.serviceItems
      .map(
        (i) =>
          `<tr><td>${i.packageName} (${i.category})</td><td style="text-align:center">${i.quantity}</td><td style="text-align:right">${formatVnd(i.unitPrice)}</td><td style="text-align:right">${formatVnd(i.lineTotal)}</td></tr>`,
      )
      .join('');
    const productRows = detail.productItems
      .map(
        (i) =>
          `<tr><td>${i.productName}</td><td style="text-align:center">${i.quantity}</td><td style="text-align:right">${formatVnd(i.unitPrice)}</td><td style="text-align:right">${formatVnd(i.lineTotal)}</td></tr>`,
      )
      .join('');

    printWin.document.write(`<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>Hóa đơn ${detail.invoiceId}</title>
  <style>
    body { font-family: Inter, Arial, sans-serif; color: #18181b; padding: 28px; }
    h1 { margin: 0 0 4px; font-size: 20px; }
    .meta { font-size: 13px; color: #52525b; margin-bottom: 18px; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px; }
    th, td { border-bottom: 1px solid #e4e4e7; padding: 8px 6px; text-align: left; }
    .totals { margin-top: 14px; font-size: 14px; }
    .totals div { display: flex; justify-content: space-between; margin: 4px 0; }
    .grand { font-weight: 700; font-size: 16px; border-top: 1px solid #18181b; padding-top: 8px; }
  </style>
</head>
<body>
  <h1>FitnessLife — Hóa đơn ${detail.invoiceId}</h1>
  <div class="meta">
    <div>Chi nhánh: ${detail.branchName} · Ngày lập: ${formatDateTimeVn(detail.createdAt)}</div>
    <div>Hội viên: ${detail.memberName} (${detail.memberId} · ${detail.memberTier}) · SĐT: ${detail.memberPhone}</div>
    <div>Hình thức: ${detail.paymentMethod} · Kênh: ${detail.channel === 'Offline' ? 'Tại quầy' : 'Online'} · Trạng thái: ${detail.status}</div>
  </div>
  <table>
    <thead><tr><th>Hạng mục</th><th style="text-align:center">SL</th><th style="text-align:right">Đơn giá</th><th style="text-align:right">Thành tiền</th></tr></thead>
    <tbody>${serviceRows}${productRows}</tbody>
  </table>
  <div class="totals">
    <div><span>Tổng tiền hàng</span><span>${formatVnd(detail.grossAmount)}</span></div>
    <div><span>Chiết khấu (${detail.memberTier})</span><span>-${formatVnd(detail.discountAmount)}</span></div>
    <div class="grand"><span>Thành tiền</span><span>${formatVnd(detail.finalAmount)}</span></div>
  </div>
</body>
</html>`);
    printWin.document.close();
    printWin.focus();
    printWin.print();
  };

  return (
    <Drawer
      open={Boolean(selectedInvoiceId)}
      title={detail ? `Chi tiết hóa đơn ${detail.invoiceId}` : 'Chi tiết hóa đơn'}
      onClose={handleClose}
    >
      {detailLoading ? (
        <LoadingState message="Đang tải chi tiết hóa đơn..." />
      ) : detailError ? (
        <ErrorState message={detailError} />
      ) : detail ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '0.875rem' }}>
          {actionError && <ErrorState message={actionError} />}

          {/* Status & Meta */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px',
              borderRadius: 'var(--fl-radius-md)',
              backgroundColor: 'var(--fl-bg-subtle)',
            }}
          >
            <div>
              <div style={{ fontWeight: 600 }}>{detail.memberName}</div>
              <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
                {detail.memberId} · {detail.memberTier} · {detail.memberPhone}
              </div>
            </div>
            <Badge
              tone={
                detail.status === 'Đã thanh toán'
                  ? 'success'
                  : detail.status === 'Chưa thanh toán'
                    ? 'warning'
                    : 'danger'
              }
            >
              {detail.status === 'Chưa thanh toán' ? 'Chờ thanh toán' : detail.status}
            </Badge>
          </div>

          {/* Basic Info */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Ngày lập</div>
              <div className="tabular-nums" style={{ fontWeight: 500 }}>
                {formatDateTimeVn(detail.createdAt)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Kênh / Thanh toán</div>
              <div style={{ fontWeight: 500 }}>
                {detail.channel === 'Offline' ? 'Tại quầy' : 'Online'} · {detail.paymentMethod}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Chi nhánh</div>
              <div style={{ fontWeight: 500 }}>{detail.branchName}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>Nhân viên lập</div>
              <div style={{ fontWeight: 500 }}>{detail.staffName ?? 'Tự động (Online)'}</div>
            </div>
          </div>

          {/* Service Items */}
          {detail.serviceItems.length > 0 && (
            <div>
              <h4 style={{ margin: '0 0 8px', fontSize: '0.875rem', fontWeight: 600 }}>
                Gói dịch vụ ({detail.serviceItems.length})
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {detail.serviceItems.map((item) => (
                  <div
                    key={item.packageId}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      border: '1px solid var(--fl-border)',
                      borderRadius: 'var(--fl-radius-sm)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 500 }}>{item.packageName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
                        {item.category} · SL: {item.quantity} × {formatVnd(item.unitPrice)}
                      </div>
                    </div>
                    <div className="tabular-nums" style={{ fontWeight: 600 }}>
                      {formatVnd(item.lineTotal)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Product Items */}
          {detail.productItems.length > 0 && (
            <div>
              <h4 style={{ margin: '0 0 8px', fontSize: '0.875rem', fontWeight: 600 }}>
                Sản phẩm bán lẻ ({detail.productItems.length})
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {detail.productItems.map((item) => (
                  <div
                    key={item.productId}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      border: '1px solid var(--fl-border)',
                      borderRadius: 'var(--fl-radius-sm)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 500 }}>{item.productName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
                        {item.productType} · SL: {item.quantity} × {formatVnd(item.unitPrice)}
                      </div>
                    </div>
                    <div className="tabular-nums" style={{ fontWeight: 600 }}>
                      {formatVnd(item.lineTotal)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Totals */}
          <div
            style={{
              borderTop: '1px solid var(--fl-border)',
              paddingTop: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--fl-text-secondary)' }}>
              <span>Tổng tiền hàng</span>
              <span className="tabular-nums">{formatVnd(detail.grossAmount)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--fl-text-secondary)' }}>
              <span>Chiết khấu hạng ({detail.memberTier})</span>
              <span className="tabular-nums">-{formatVnd(detail.discountAmount)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1rem' }}>
              <span>Thành tiền</span>
              <span className="tabular-nums">{formatVnd(detail.finalAmount)}</span>
            </div>
          </div>

          <Button variant="outline" size="sm" onClick={handlePrintInvoice} style={{ width: '100%' }}>
            <Printer size={14} />
            In hóa đơn
          </Button>

          {/* Cancel Info */}
          {detail.status === 'Đã hủy' && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--fl-radius-md)',
                backgroundColor: 'var(--fl-danger-soft)',
                color: 'var(--fl-danger)',
                fontSize: '0.8125rem',
              }}
            >
              <div>
                <strong>Đã hủy lúc:</strong> {formatDateTimeVn(detail.cancelledAt)}
              </div>
              <div>
                <strong>Lý do:</strong> {detail.cancelReason ?? '—'}
              </div>
            </div>
          )}

          {/* Actions */}
          {detail.status === 'Chưa thanh toán' && !showCancelForm && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                borderTop: '1px solid var(--fl-border)',
                paddingTop: '14px',
              }}
            >
              <FormField label="Phương thức xác nhận thanh toán" htmlFor="pay-method-select">
                <select
                  id="pay-method-select"
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 'var(--fl-radius-md)',
                    border: '1px solid var(--fl-border)',
                  }}
                >
                  <option value="Tiền mặt">Tiền mặt</option>
                  <option value="VNPay">VNPay</option>
                  <option value="Thẻ">Thẻ</option>
                </select>
              </FormField>
              <div style={{ display: 'flex', gap: '8px' }}>
                <Button
                  variant="primary"
                  loading={actionLoading}
                  onClick={() => void payInvoice(detail.invoiceId, payMethod)}
                  style={{ flex: 1 }}
                >
                  Xác nhận thanh toán
                </Button>
                <Button
                  variant="danger"
                  disabled={actionLoading}
                  onClick={() => setShowCancelForm(true)}
                >
                  Hủy hóa đơn
                </Button>
              </div>
            </div>
          )}

          {detail.status === 'Đã thanh toán' && !showCancelForm && (
            <div style={{ borderTop: '1px solid var(--fl-border)', paddingTop: '14px' }}>
              <Button
                variant="outline"
                disabled={actionLoading}
                onClick={() => setShowCancelForm(true)}
                style={{ width: '100%', color: 'var(--fl-danger)', borderColor: 'var(--fl-danger)' }}
              >
                Hủy hóa đơn (Lưu vết)
              </Button>
            </div>
          )}

          {showCancelForm && (
            <div
              style={{
                borderTop: '1px solid var(--fl-border)',
                paddingTop: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <FormField label="Lý do hủy hóa đơn *" htmlFor="cancel-reason">
                <textarea
                  id="cancel-reason"
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Nhập lý do hủy (tối thiểu 3 ký tự)..."
                  style={{
                    padding: '8px 10px',
                    borderRadius: 'var(--fl-radius-md)',
                    border: '1px solid var(--fl-border)',
                    fontFamily: 'inherit',
                  }}
                />
              </FormField>
              {detail.productItems.length > 0 && detail.status === 'Đã thanh toán' && (
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8125rem' }}>
                  <input
                    type="checkbox"
                    checked={restockProducts}
                    onChange={(e) => setRestockProducts(e.target.checked)}
                  />
                  Hoàn trả số lượng sản phẩm về kho chi nhánh
                </label>
              )}
              <div style={{ display: 'flex', gap: '8px' }}>
                <Button
                  variant="danger"
                  loading={actionLoading}
                  disabled={cancelReason.trim().length < 3}
                  onClick={() => void handleCancelSubmit()}
                  style={{ flex: 1 }}
                >
                  Xác nhận hủy
                </Button>
                <Button
                  variant="outline"
                  disabled={actionLoading}
                  onClick={() => setShowCancelForm(false)}
                >
                  Đóng
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </Drawer>
  );
}
