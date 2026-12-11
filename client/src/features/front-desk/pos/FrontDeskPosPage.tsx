import '../../../styles/cal-portal.css';
import { useState } from 'react';
import { CheckCircle2, Minus, Plus, Printer, Search, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
} from '../../../components/ui';
import { useAuth } from '../../../hooks/useAuth';
import { formatDateTimeVn, formatVnd } from '../../../utils/formatters';
import { RegisterMemberModal } from '../members/components/RegisterMemberModal';
import type { PaymentMethod, PosCheckoutReceipt } from '../types';
import { FrontDeskPosProvider } from './FrontDeskPosContext';
import { useFrontDeskPos } from './frontDeskPosContextInstance';

const SERVICE_CATEGORIES = [
  { id: 'all', label: 'Tất cả' },
  { id: 'Gym', label: 'Gym' },
  { id: 'Yoga', label: 'Yoga' },
  { id: 'PT 1-1', label: 'PT' },
  { id: 'Spa', label: 'Spa' },
] as const;

const PRODUCT_CATEGORIES = [
  { id: 'all', label: 'Tất cả' },
  { id: 'Thực phẩm bổ sung', label: 'Thực phẩm bổ sung' },
  { id: 'Phụ kiện', label: 'Phụ kiện' },
  { id: 'Đồ tập', label: 'Đồ tập' },
  { id: 'Nước uống', label: 'Nước uống' },
] as const;

const PAYMENT_METHODS: readonly PaymentMethod[] = ['Tiền mặt', 'VNPay', 'Thẻ'];

function formatDurationLabel(days: number | null, ptSessions: number | null): string {
  const parts: string[] = [];
  if (days) {
    parts.push(days >= 30 && days % 30 === 0 ? `Thời hạn: ${days / 30} tháng` : `Thời hạn: ${days} ngày`);
  }
  if (ptSessions) {
    parts.push(`${ptSessions} buổi PT`);
  }
  return parts.join(' · ') || 'Theo lượt sử dụng';
}

function printPosReceipt(receipt: PosCheckoutReceipt) {
  const win = window.open('', '_blank', 'width=700,height=820');
  if (!win) {
    window.print();
    return;
  }
  const rows = [
    ...receipt.serviceItems.map(
      (i) =>
        `<tr><td>${i.packageName}</td><td style="text-align:center">${i.quantity}</td><td style="text-align:right">${formatVnd(i.unitPrice)}</td><td style="text-align:right">${formatVnd(i.lineTotal)}</td></tr>`,
    ),
    ...receipt.productItems.map(
      (i) =>
        `<tr><td>${i.productName}</td><td style="text-align:center">${i.quantity}</td><td style="text-align:right">${formatVnd(i.unitPrice)}</td><td style="text-align:right">${formatVnd(i.lineTotal)}</td></tr>`,
    ),
  ].join('');

  win.document.write(`<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>Biên lai ${receipt.invoiceId}</title>
  <style>
    body { font-family: Inter, Arial, sans-serif; color: #18181b; padding: 28px; }
    h1 { margin: 0 0 6px; font-size: 20px; }
    .meta { font-size: 13px; color: #52525b; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px; }
    th, td { border-bottom: 1px solid #e4e4e7; padding: 8px 6px; text-align: left; }
    .totals div { display: flex; justify-content: space-between; margin: 4px 0; font-size: 14px; }
    .grand { font-weight: 700; font-size: 16px; border-top: 1px solid #18181b; padding-top: 8px; }
  </style>
</head>
<body>
  <h1>FitnessLife — Biên lai thanh toán ${receipt.invoiceId}</h1>
  <div class="meta">
    <div>Chi nhánh: ${receipt.branchName} · Ngày: ${formatDateTimeVn(receipt.createdAt)}</div>
    <div>Hội viên: ${receipt.memberName} (${receipt.memberId} · ${receipt.memberTier}) · SĐT: ${receipt.memberPhone}</div>
    <div>Thu ngân: ${receipt.staffName} · Hình thức: ${receipt.paymentMethod}</div>
  </div>
  <table>
    <thead><tr><th>Mặt hàng</th><th style="text-align:center">SL</th><th style="text-align:right">Đơn giá</th><th style="text-align:right">Thành tiền</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="totals">
    <div><span>Tổng tiền</span><span>${formatVnd(receipt.grossAmount)}</span></div>
    <div><span>Giảm giá hạng hội viên</span><span>-${formatVnd(receipt.discountAmount)}</span></div>
    <div class="grand"><span>Thành tiền</span><span>${formatVnd(receipt.finalAmount)}</span></div>
  </div>
</body>
</html>`);
  win.document.close();
  win.focus();
  win.print();
}

function FrontDeskPosContent() {
  const { user } = useAuth();
  const {
    catalog,
    catalogLoading,
    catalogError,
    catalogTab,
    setCatalogTab,
    categoryFilter,
    setCategoryFilter,
    catalogSearch,
    setCatalogSearch,
    memberSearch,
    setMemberSearch,
    memberResults,
    memberSearching,
    selectedMember,
    selectMember,
    cart,
    addPackageToCart,
    addProductToCart,
    updateCartQty,
    removeFromCart,
    paymentMethod,
    setPaymentMethod,
    grossTotal,
    discountAmount,
    finalTotal,
    checkingOut,
    checkoutError,
    receipt,
    closeReceipt,
    submitCheckout,
    refreshCatalog,
  } = useFrontDeskPos();

  const [quickRegOpen, setQuickRegOpen] = useState(false);

  const q = catalogSearch.trim().toLowerCase();
  const filteredPackages = (catalog?.packages ?? []).filter((p) => {
    if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
    if (q && !p.packageName.toLowerCase().includes(q) && !p.packageId.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  const filteredProducts = (catalog?.products ?? []).filter((p) => {
    if (categoryFilter !== 'all' && p.productType !== categoryFilter) return false;
    if (q && !p.productName.toLowerCase().includes(q) && !p.productId.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  const categories = catalogTab === 'services' ? SERVICE_CATEGORIES : PRODUCT_CATEGORIES;

  return (
    <div className="cal-portal flex flex-col gap-6 text-zinc-950 w-full min-w-0">
      <div>
        <h1 className="m-0 text-3xl font-bold tracking-tight text-zinc-950">Quầy thanh toán</h1>
        <p className="mt-1.5 mb-0 text-base text-zinc-600">
          Lập hóa đơn bán gói dịch vụ và sản phẩm tại chi nhánh.
        </p>
      </div>

      {/* 2-Column POS Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.45fr)_minmax(360px,1fr)] gap-6 items-start min-w-0">
        {/* Left: Catalog */}
        <div className="min-w-0 rounded-2xl border border-zinc-300 bg-white p-3.5 sm:p-5 flex flex-col gap-5 cal-shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
            <div className="inline-flex items-center gap-1 rounded-xl bg-zinc-200/80 border border-zinc-300 p-1">
              <button
                type="button"
                className={`rounded-lg px-4 py-2 text-[15px] transition ${
                  catalogTab === 'services'
                    ? 'bg-white font-bold text-zinc-950 cal-shadow-segment'
                    : 'font-medium text-zinc-700 hover:text-zinc-950'
                }`}
                onClick={() => setCatalogTab('services')}
              >
                Gói dịch vụ
              </button>
              <button
                type="button"
                className={`rounded-lg px-4 py-2 text-[15px] transition ${
                  catalogTab === 'products'
                    ? 'bg-white font-bold text-zinc-950 cal-shadow-segment'
                    : 'font-medium text-zinc-700 hover:text-zinc-950'
                }`}
                onClick={() => setCatalogTab('products')}
              >
                Sản phẩm
              </button>
            </div>

            <div className="relative flex-1 min-w-0 w-full sm:min-w-[220px] sm:max-w-[300px]">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-600" />
              <input
                type="search"
                className="h-11 w-full rounded-xl border border-zinc-300 bg-white pl-10 pr-4 text-[15px] font-medium text-zinc-950 placeholder:text-zinc-500 focus:border-zinc-950 focus:outline-none"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Tìm tên hoặc mã mặt hàng..."
              />
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`rounded-full px-4 py-1.5 text-sm font-semibold border transition ${
                  categoryFilter === cat.id
                    ? 'bg-zinc-950 border-zinc-950 text-white'
                    : 'bg-white border-zinc-300 text-zinc-700 hover:border-zinc-950 hover:bg-zinc-100'
                }`}
                onClick={() => setCategoryFilter(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Catalog Grid */}
          {catalogError ? (
            <ErrorState message={catalogError} onRetry={refreshCatalog} />
          ) : catalogLoading && !catalog ? (
            <LoadingState message="Đang tải danh mục bán hàng..." />
          ) : catalogTab === 'services' ? (
            filteredPackages.length === 0 ? (
              <EmptyState title="Không tìm thấy gói dịch vụ phù hợp" />
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '14px' }}>
                {filteredPackages.map((pkg) => {
                  const suspended = pkg.branchStatus === 'Tạm ngừng';
                  return (
                    <div
                      key={pkg.packageId}
                      className={`rounded-xl border border-zinc-300 bg-white p-4 flex flex-col justify-between gap-4 transition cal-shadow-card ${
                        suspended ? 'opacity-55' : 'hover:-translate-y-0.5 hover:border-zinc-950'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="mono text-xs font-medium text-zinc-600">
                            {pkg.packageId}
                          </span>
                          <Badge tone={suspended ? 'danger' : 'neutral'}>
                            {suspended ? 'Tạm ngừng' : pkg.category === 'PT 1-1' ? 'PT' : pkg.category}
                          </Badge>
                        </div>
                        <div className="mt-2 text-base font-bold text-zinc-950">
                          {pkg.packageName}
                        </div>
                        <div className="mt-1 text-sm text-zinc-600">
                          {formatDurationLabel(pkg.durationDays, pkg.ptSessions)}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="tabular-nums text-lg font-bold text-zinc-950">
                          {formatVnd(pkg.unitPrice)}
                        </span>
                        <button
                          type="button"
                          className="inline-flex items-center justify-center h-9 px-4 rounded-lg border border-zinc-950 text-white text-sm font-semibold disabled:opacity-40 cal-shadow-btn-primary"
                          disabled={suspended}
                          onClick={() => addPackageToCart(pkg)}
                        >
                          Thêm
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : filteredProducts.length === 0 ? (
            <EmptyState title="Không tìm thấy sản phẩm phù hợp" />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '14px' }}>
              {filteredProducts.map((prod) => {
                const outOfStock = prod.stockQty <= 0;
                return (
                  <div
                    key={prod.productId}
                    className={`rounded-xl border border-zinc-300 bg-white p-4 flex flex-col justify-between gap-4 transition cal-shadow-card ${
                      outOfStock ? 'opacity-55' : 'hover:-translate-y-0.5 hover:border-zinc-950'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="mono text-xs font-medium text-zinc-600">
                          {prod.productId}
                        </span>
                        <Badge tone={outOfStock ? 'danger' : prod.stockQty <= 10 ? 'warning' : 'neutral'}>
                          {outOfStock ? 'Hết hàng' : `Tồn: ${prod.stockQty}`}
                        </Badge>
                      </div>
                      <div className="mt-2 text-base font-bold text-zinc-950">
                        {prod.productName}
                      </div>
                      <div className="mt-1 text-sm text-zinc-600">
                        {prod.productType}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="tabular-nums text-lg font-bold text-zinc-950">
                        {formatVnd(prod.unitPrice)}
                      </span>
                      <button
                        type="button"
                        className="inline-flex items-center justify-center h-9 px-4 rounded-lg border border-zinc-950 text-white text-sm font-semibold disabled:opacity-40 cal-shadow-btn-primary"
                        disabled={outOfStock}
                        onClick={() => addProductToCart(prod)}
                      >
                        Thêm
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Customer + Cart */}
        <div className="min-w-0" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Customer Card */}
          <Card style={{ padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600 }}>Khách hàng / Hội viên</h2>
              <button
                type="button"
                onClick={() => setQuickRegOpen(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: 'var(--fl-text-primary)',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                }}
              >
                + Đăng ký nhanh
              </button>
            </div>

            <div style={{ position: 'relative' }}>
              <Search size={14} color="var(--fl-text-muted)" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="search"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Tìm mã HV, SĐT hoặc CCCD..."
                style={{
                  width: '100%',
                  padding: '8px 10px 8px 32px',
                  borderRadius: 'var(--fl-radius-md)',
                  border: '1px solid var(--fl-border)',
                  fontSize: '0.8125rem',
                }}
              />

              {(memberSearching || memberResults.length > 0) && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 4px)',
                    left: 0,
                    right: 0,
                    backgroundColor: 'var(--fl-bg-surface)',
                    border: '1px solid var(--fl-border-strong)',
                    borderRadius: 'var(--fl-radius-md)',
                    boxShadow: 'var(--fl-shadow-md)',
                    zIndex: 20,
                    maxHeight: '220px',
                    overflowY: 'auto',
                  }}
                >
                  {memberSearching ? (
                    <div style={{ padding: '10px 12px', fontSize: '0.8125rem', color: 'var(--fl-text-muted)' }}>
                      Đang tìm hội viên...
                    </div>
                  ) : (
                    memberResults.map((m) => (
                      <button
                        key={m.memberId}
                        type="button"
                        onClick={() => selectMember(m)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '9px 12px',
                          border: 'none',
                          borderBottom: '1px solid var(--fl-border)',
                          background: 'transparent',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.8125rem' }}>{m.fullName}</div>
                          <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--fl-text-muted)' }}>
                            {m.memberId} · {m.phone}
                          </div>
                        </div>
                        <Badge tone="neutral">{m.tierName}</Badge>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {selectedMember && (
              <div
                style={{
                  marginTop: '12px',
                  padding: '12px',
                  borderRadius: 'var(--fl-radius-md)',
                  backgroundColor: 'var(--fl-bg-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{selectedMember.fullName}</span>
                    <Badge tone="neutral">{selectedMember.tierName}</Badge>
                  </div>
                  <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginTop: '2px' }}>
                    {selectedMember.memberId} · {selectedMember.phone}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-secondary)', marginTop: '2px' }}>
                    Ưu đãi áp dụng theo hạng {selectedMember.tierName} (-{Math.round(selectedMember.discountRate * 100)}%)
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => selectMember(null)}>
                  Đổi hội viên
                </Button>
              </div>
            )}
          </Card>

          {/* Current Invoice Card */}
          <Card style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600 }}>Hóa đơn hiện tại</h2>
                <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginTop: '2px' }}>
                  Kênh: Tại quầy · NV: {user?.displayName ?? 'Lễ tân'}
                </div>
              </div>
              <Badge tone="neutral">Tại quầy</Badge>
            </div>

            {checkoutError && <ErrorState message={checkoutError} />}

            {cart.length === 0 ? (
              <div style={{ padding: '20px 0', textAlign: 'center', fontSize: '0.8125rem', color: 'var(--fl-text-muted)' }}>
                Chưa có mặt hàng nào. Chọn gói dịch vụ hoặc sản phẩm ở bên trái.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {cart.map((item) => (
                  <div
                    key={`${item.kind}:${item.id}`}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr auto auto auto',
                      gap: '8px',
                      alignItems: 'center',
                      paddingBottom: '10px',
                      borderBottom: '1px solid var(--fl-border)',
                      fontSize: '0.8125rem',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{item.name}</div>
                      <div className="tabular-nums" style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)' }}>
                        {formatVnd(item.unitPrice)}
                      </div>
                    </div>

                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <button
                        type="button"
                        aria-label="Giảm số lượng"
                        onClick={() => updateCartQty(item.kind, item.id, -1)}
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '4px',
                          border: '1px solid var(--fl-border)',
                          background: '#ffffff',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Minus size={12} />
                      </button>
                      <span className="tabular-nums" style={{ minWidth: '22px', textAlign: 'center', fontWeight: 600 }}>
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Tăng số lượng"
                        onClick={() => updateCartQty(item.kind, item.id, 1)}
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '4px',
                          border: '1px solid var(--fl-border)',
                          background: '#ffffff',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Plus size={12} />
                      </button>
                    </div>

                    <div className="tabular-nums" style={{ fontWeight: 600, textAlign: 'right', minWidth: '82px' }}>
                      {formatVnd(item.unitPrice * item.quantity)}
                    </div>

                    <button
                      type="button"
                      aria-label="Xóa mặt hàng"
                      onClick={() => removeFromCart(item.kind, item.id)}
                      style={{ background: 'none', border: 'none', color: 'var(--fl-text-muted)', cursor: 'pointer', padding: '4px' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Payment Method */}
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--fl-text-muted)', marginBottom: '6px' }}>
                Hình thức thanh toán
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                {PAYMENT_METHODS.map((m) => {
                  const active = paymentMethod === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      style={{
                        padding: '7px 8px',
                        borderRadius: 'var(--fl-radius-md)',
                        border: active ? '1px solid #18181b' : '1px solid var(--fl-border)',
                        backgroundColor: active ? '#18181b' : 'var(--fl-bg-surface)',
                        color: active ? '#ffffff' : 'var(--fl-text-secondary)',
                        fontSize: '0.8125rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Totals */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.875rem', borderTop: '1px solid var(--fl-border)', paddingTop: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--fl-text-secondary)' }}>
                <span>Tổng tiền</span>
                <span className="tabular-nums">{formatVnd(grossTotal)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--fl-text-secondary)' }}>
                <span>Giảm giá (Hệ thống tính)</span>
                <span className="tabular-nums" style={{ color: 'var(--fl-success)', fontWeight: 600 }}>
                  -{formatVnd(discountAmount)}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 700, marginTop: '4px' }}>
                <span>Thành tiền</span>
                <span className="tabular-nums">{formatVnd(finalTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              className="w-full h-12 rounded-xl border border-zinc-950 text-white text-base font-bold transition active:translate-y-px disabled:opacity-45 cal-shadow-btn-primary"
              disabled={checkingOut || !selectedMember || cart.length === 0}
              onClick={() => void submitCheckout()}
            >
              {checkingOut ? 'Đang xử lý thanh toán...' : 'Thanh toán'}
            </button>
          </Card>
        </div>
      </div>

      {/* Quick Register Member Modal */}
      <RegisterMemberModal
        open={quickRegOpen}
        onClose={() => setQuickRegOpen(false)}
        onCreated={(member) => {
          setQuickRegOpen(false);
          selectMember(member);
        }}
      />

      {/* Payment Receipt Modal */}
      <Modal open={Boolean(receipt)} title="Thanh toán thành công" onClose={closeReceipt}>
        {receipt && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.875rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', borderRadius: 'var(--fl-radius-md)', backgroundColor: 'var(--fl-success-soft)', color: 'var(--fl-success)' }}>
              <CheckCircle2 size={20} />
              <div>
                <div style={{ fontWeight: 700 }}>Hóa đơn {receipt.invoiceId} đã được thanh toán</div>
                <div style={{ fontSize: '0.75rem' }}>
                  Hạng hiện tại: {receipt.memberTier} · Điểm tích lũy: {receipt.memberLoyaltyPoints}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8125rem' }}>
              <div><strong>Hội viên:</strong> {receipt.memberName} ({receipt.memberId})</div>
              <div><strong>Hình thức:</strong> {receipt.paymentMethod} · <strong>Chi nhánh:</strong> {receipt.branchName}</div>
              <div><strong>Tổng tiền hàng:</strong> {formatVnd(receipt.grossAmount)}</div>
              <div><strong>Giảm giá:</strong> -{formatVnd(receipt.discountAmount)}</div>
              <div style={{ fontSize: '1rem', fontWeight: 700, marginTop: '4px' }}>
                Thành tiền: {formatVnd(receipt.finalAmount)}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <Button variant="outline" onClick={() => printPosReceipt(receipt)}>
                <Printer size={14} />
                In hóa đơn
              </Button>
              <Button variant="primary" onClick={closeReceipt}>
                Hoàn tất
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function FrontDeskPosPage() {
  return (
    <FrontDeskPosProvider>
      <FrontDeskPosContent />
    </FrontDeskPosProvider>
  );
}
