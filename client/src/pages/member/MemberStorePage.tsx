import '../../styles/cal-portal.css';
import { useEffect, useMemo, useState } from 'react';
import {
  Dumbbell,
  Heart,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingCart,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../components/ui';
import { memberCartStorage } from '../../services/memberCartStorage';
import {
  memberPortalApi,
  type MemberOverviewDto,
  type MemberStoreCatalogDto,
} from '../../services/memberPortalApi';
import { ApiClientError } from '../../types/api.types';

interface CartItem {
  kind: 'package' | 'product';
  id: string;
  name: string;
  price: number;
  qty: number;
}

type StoreTab = 'packages' | 'products';
type SortOrder = 'default' | 'price_asc' | 'price_desc';

function formatCurrency(v: number): string {
  return `${Math.round(v).toLocaleString('vi-VN')} ₫`;
}

function getPackageIcon(category: string) {
  const norm = category.toLowerCase();
  if (norm.includes('yoga')) return <Sparkles size={16} aria-hidden="true" />;
  if (norm.includes('pt')) return <UserCheck size={16} aria-hidden="true" />;
  if (norm.includes('spa')) return <Heart size={16} aria-hidden="true" />;
  return <Dumbbell size={16} aria-hidden="true" />;
}

function getProductImage(name: string): string | null {
  const lower = name.toLowerCase();
  if (lower.includes('bình') || lower.includes('chai')) return '/images/store_bottle.jpg';
  if (lower.includes('khăn')) return '/images/store_towel.jpg';
  if (lower.includes('dây kéo') || lower.includes('bọc cổ tay') || lower.includes('găng')) {
    return '/images/store_straps.jpg';
  }
  return null;
}

export function MemberStorePage() {
  const navigate = useNavigate();
  const initialCart = memberCartStorage.getCart();
  const [branchId, setBranchId] = useState(initialCart.branchId);
  const [activeTab, setActiveTab] = useState<StoreTab>('packages');
  const [packageFilter, setPackageFilter] = useState<string>('Tất cả');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('default');
  const [catalog, setCatalog] = useState<MemberStoreCatalogDto | null>(null);
  const [memberProfile, setMemberProfile] = useState<MemberOverviewDto['profile'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(initialCart.items);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void memberPortalApi
      .getOverview()
      .then((res) => {
        if (active) setMemberProfile(res.data.profile);
      })
      .catch(() => {
        // Ignore if overview is unavailable in isolated unit tests
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await memberPortalApi.getStoreCatalog({
          branchId,
          search: search.trim() || undefined,
          category: 'all',
        });
        if (active) {
          setCatalog(res.data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Không thể tải danh mục cửa hàng');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [branchId, search]);

  function syncCartStorage(nextItems: CartItem[], nextBranchId = branchId) {
    const branchName =
      catalog?.branches.find((b) => b.maChiNhanh === nextBranchId)?.tenChiNhanh ??
      `Chi nhánh ${nextBranchId}`;
    memberCartStorage.setCart({
      branchId: nextBranchId,
      branchName,
      items: nextItems,
    });
  }

  function addToCart(item: Omit<CartItem, 'qty'>) {
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.kind === item.kind && x.id === item.id);
      const next =
        idx >= 0
          ? prev.map((x, i) => (i === idx ? { ...x, qty: x.qty + 1 } : x))
          : [...prev, { ...item, qty: 1 }];
      syncCartStorage(next);
      return next;
    });
  }

  function updateQty(kind: CartItem['kind'], id: string, delta: number) {
    setCart((prev) => {
      const next = prev
        .map((x) => (x.kind === kind && x.id === id ? { ...x, qty: x.qty + delta } : x))
        .filter((x) => x.qty > 0);
      syncCartStorage(next);
      return next;
    });
  }

  function handleProceedToCheckout() {
    if (cart.length === 0) return;
    syncCartStorage(cart);
    setCartOpen(false);
    navigate('/member/checkout');
  }

  const filteredPackages = useMemo(() => {
    const items = catalog?.packages ?? [];
    const byType =
      packageFilter === 'Tất cả'
        ? items
        : items.filter((p) => {
            if (packageFilter === 'PT') return p.phanLoaiDichVu.toLowerCase().includes('pt');
            return p.phanLoaiDichVu.toLowerCase() === packageFilter.toLowerCase();
          });
    if (sortOrder === 'price_asc') return [...byType].sort((a, b) => a.donGiaNiemYet - b.donGiaNiemYet);
    if (sortOrder === 'price_desc') return [...byType].sort((a, b) => b.donGiaNiemYet - a.donGiaNiemYet);
    return byType;
  }, [catalog?.packages, packageFilter, sortOrder]);

  const sortedProducts = useMemo(() => {
    const items = catalog?.products ?? [];
    if (sortOrder === 'price_asc') return [...items].sort((a, b) => a.donGiaNiemYet - b.donGiaNiemYet);
    if (sortOrder === 'price_desc') return [...items].sort((a, b) => b.donGiaNiemYet - a.donGiaNiemYet);
    return items;
  }, [catalog?.products, sortOrder]);

  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, c) => sum + c.price * c.qty, 0);
  const discountRate = memberProfile?.tyLeChietKhau ?? 0;
  const discountAmount = Math.round(subtotal * discountRate);
  const finalTotal = Math.max(0, subtotal - discountAmount);

  return (
    <div className="cal-portal flex flex-col gap-6 text-zinc-950">
      {/* Header */}
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="m-0 text-3xl font-bold tracking-tight text-zinc-950">
              Cửa hàng
            </h1>
            <p className="mt-1 mb-0 text-base text-zinc-600">
              Khám phá các gói tập và sản phẩm phù hợp với bạn.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-zinc-300 bg-white text-sm font-semibold text-zinc-950 hover:bg-zinc-100 hover:border-zinc-950 transition cal-shadow-btn-outline"
          >
            <ShoppingCart size={15} aria-hidden="true" />
            <span>Giỏ hàng</span>
            <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#242424] text-[#FFFFFF] text-[11px] font-semibold tabular-nums">
              {totalQty}
            </span>
          </button>
        </div>

        {/* Stitch underline tabs */}
        <div
          role="tablist"
          aria-label="Danh mục cửa hàng"
          className="flex items-center gap-6 border-b border-[#E5E7EB]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'packages'}
            onClick={() => setActiveTab('packages')}
            className={`pb-2.5 border-b-2 text-[14px] leading-5 font-medium transition-colors ${
              activeTab === 'packages'
                ? 'border-[#242424] text-[#242424]'
                : 'border-transparent text-[#676B75] hover:text-[#242424]'
            }`}
          >
            Gói dịch vụ
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'products'}
            onClick={() => setActiveTab('products')}
            className={`pb-2.5 border-b-2 text-[14px] leading-5 font-medium transition-colors ${
              activeTab === 'products'
                ? 'border-[#242424] text-[#242424]'
                : 'border-transparent text-[#676B75] hover:text-[#242424]'
            }`}
          >
            Sản phẩm
          </button>
        </div>
      </header>

      {/* Search + Branch + Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex items-center flex-1 w-full sm:w-auto sm:min-w-[240px] max-w-md">
          <Search size={15} className="absolute left-3 text-[#676B75] pointer-events-none" aria-hidden="true" />
          <input
            id="store-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm kiếm gói dịch vụ hoặc sản phẩm..."
            aria-label="Tìm kiếm"
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[14px] text-[#242424] placeholder:text-[#676B75] focus:outline-none focus:border-[#242424]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <select
            id="store-branch"
            aria-label="Chi nhánh giao dịch"
            value={branchId}
            onChange={(e) => {
              const nextBranch = e.target.value;
              setBranchId(nextBranch);
              setCart([]);
              syncCartStorage([], nextBranch);
            }}
            className="w-full sm:w-auto h-10 px-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[13px] font-medium text-[#242424] focus:outline-none focus:border-[#242424]"
          >
            {(
              catalog?.branches ?? [
                { maChiNhanh: 'CN01', tenChiNhanh: 'Chi nhánh CN01', trangThai: 'Đang hoạt động' },
              ]
            ).map((b) => (
              <option key={b.maChiNhanh} value={b.maChiNhanh}>
                {b.tenChiNhanh} ({b.maChiNhanh})
              </option>
            ))}
          </select>

          <select
            aria-label="Sắp xếp"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as SortOrder)}
            className="w-full sm:w-auto h-10 px-3 rounded-lg border border-[#E5E7EB] bg-[#FFFFFF] text-[13px] font-medium text-[#242424] focus:outline-none focus:border-[#242424]"
          >
            <option value="default">Sắp xếp: Mặc định</option>
            <option value="price_asc">Giá: Thấp đến cao</option>
            <option value="price_desc">Giá: Cao đến thấp</option>
          </select>
        </div>
      </div>

      {/* Category Filter Pills (for Packages tab) */}
      {activeTab === 'packages' && (
        <div className="flex flex-wrap items-center gap-2">
          {['Tất cả', 'Gym', 'Yoga', 'PT', 'Spa'].map((chip) => {
            const active = packageFilter === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => setPackageFilter(chip)}
                className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-[#242424] text-[#FFFFFF]'
                    : 'bg-[#F3F4F6] text-[#676B75] hover:text-[#242424]'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Grid */}
      {loading ? (
        <LoadingState message="Đang tải danh mục cửa hàng..." />
      ) : error || !catalog ? (
        <ErrorState message={error ?? 'Không có dữ liệu cửa hàng'} />
      ) : activeTab === 'packages' ? (
        filteredPackages.length === 0 ? (
          <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-6">
            <EmptyState title="Không tìm thấy gói dịch vụ phù hợp" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPackages.map((pkg) => {
              const suspended = pkg.trangThaiTaiChiNhanh !== 'Đang hoạt động';
              return (
                <div
                  key={pkg.maGoi}
                  className="rounded-2xl border border-zinc-300 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-9 h-9 rounded-lg bg-[#F3F4F6] text-[#242424] flex items-center justify-center">
                        {getPackageIcon(pkg.phanLoaiDichVu)}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {suspended && <Badge tone="danger">Tạm ngừng</Badge>}
                        <Badge tone="neutral">{pkg.phanLoaiDichVu}</Badge>
                      </div>
                    </div>

                    <div>
                      <h2 className="m-0 text-[15px] leading-5 font-semibold text-[#242424]">
                        {pkg.tenGoi}
                      </h2>
                      <p className="m-0 mt-1 text-[13px] leading-[18px] text-[#676B75]">
                        {pkg.thoiHanSuDung ? `Thời hạn: ${pkg.thoiHanSuDung} ngày` : 'Theo gói'}
                        {pkg.soBuoiPT ? ` · ${pkg.soBuoiPT} buổi PT` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    <div className="tabular-nums text-[20px] leading-7 font-semibold text-[#242424]">
                      {formatCurrency(pkg.donGiaNiemYet)}
                    </div>
                    <Button
                      variant="primary"
                      className="w-full"
                      disabled={suspended}
                      onClick={() =>
                        addToCart({
                          kind: 'package',
                          id: pkg.maGoi,
                          name: pkg.tenGoi,
                          price: pkg.donGiaNiemYet,
                        })
                      }
                    >
                      {suspended ? 'Tạm ngừng tại chi nhánh' : 'Thêm vào giỏ'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : sortedProducts.length === 0 ? (
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-6">
          <EmptyState title="Không tìm thấy sản phẩm phù hợp" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedProducts.map((prod) => {
            const outOfStock = prod.soLuongTon <= 0;
            const imgSrc = getProductImage(prod.tenSanPham);
            return (
              <div
                key={prod.maSanPham}
                className="rounded-2xl border border-zinc-300 bg-white overflow-hidden transition hover:-translate-y-0.5 hover:border-zinc-950 cal-shadow-card flex flex-col"
              >
                <div className="h-44 bg-[#F3F4F6] flex items-center justify-center overflow-hidden border-b border-[#E5E7EB]">
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={prod.tenSanPham}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package size={36} className="text-[#9CA3AF]" aria-hidden="true" />
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] text-[#676B75]">{prod.loaiSanPham}</span>
                      <Badge
                        tone={
                          outOfStock
                            ? 'danger'
                            : prod.trangThaiTonKho === 'Sắp hết hàng'
                              ? 'warning'
                              : 'success'
                        }
                      >
                        {outOfStock ? 'Tạm hết hàng' : prod.trangThaiTonKho}
                      </Badge>
                    </div>
                    <h2 className="m-0 text-[15px] leading-5 font-semibold text-[#242424]">
                      {prod.tenSanPham}
                    </h2>
                  </div>

                  <div className="flex flex-col gap-3">
                    <div className="tabular-nums text-[20px] leading-7 font-semibold text-[#242424]">
                      {formatCurrency(prod.donGiaNiemYet)}
                    </div>
                    <Button
                      variant={outOfStock ? 'outline' : 'primary'}
                      className="w-full"
                      disabled={outOfStock}
                      onClick={() =>
                        addToCart({
                          kind: 'product',
                          id: prod.maSanPham,
                          name: prod.tenSanPham,
                          price: prod.donGiaNiemYet,
                        })
                      }
                    >
                      {outOfStock ? 'Hết hàng' : 'Thêm vào giỏ'}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cart Slide-over Drawer (Stitch MemberStore) */}
      {cartOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Giỏ hàng của bạn"
          className="fixed inset-0 z-50 flex justify-end bg-black/25"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCartOpen(false);
          }}
        >
          <div className="w-full max-w-[400px] h-full bg-[#FFFFFF] border-l border-[#E5E7EB] flex flex-col justify-between shadow-xl">
            <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
              <h2 className="m-0 text-[16px] leading-6 font-semibold text-[#242424]">
                Giỏ hàng của bạn
              </h2>
              <button
                type="button"
                aria-label="Đóng giỏ hàng"
                onClick={() => setCartOpen(false)}
                className="p-1.5 rounded-md text-[#676B75] hover:text-[#242424] hover:bg-[#F3F4F6]"
              >
                <X size={16} />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="p-6 my-auto">
                <EmptyState
                  title="Giỏ hàng trống"
                  description="Chọn gói tập hoặc sản phẩm để đặt mua."
                />
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-5 divide-y divide-[#E5E7EB]">
                  {cart.map((item) => (
                    <div key={`${item.kind}:${item.id}`} className="py-4 flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[14px] font-semibold text-[#242424]">
                            {item.name}
                          </div>
                          <div className="tabular-nums text-[13px] text-[#676B75] mt-0.5">
                            {formatCurrency(item.price)}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label="Xóa"
                          onClick={() => updateQty(item.kind, item.id, -item.qty)}
                          className="p-1 rounded text-[#676B75] hover:text-[#E40014]"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      {item.kind === 'package' ? (
                        <div className="text-[12px] text-[#676B75]">
                          Gói dịch vụ (Số lượng: {item.qty})
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            aria-label="Giảm"
                            onClick={() => updateQty(item.kind, item.id, -1)}
                            className="w-7 h-7 rounded border border-[#E5E7EB] bg-[#FFFFFF] flex items-center justify-center text-[#242424] hover:bg-[#F3F4F6]"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="tabular-nums min-w-[20px] text-center text-[13px] font-medium text-[#242424]">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            aria-label="Tăng"
                            onClick={() => updateQty(item.kind, item.id, 1)}
                            className="w-7 h-7 rounded border border-[#E5E7EB] bg-[#FFFFFF] flex items-center justify-center text-[#242424] hover:bg-[#F3F4F6]"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#E5E7EB] p-5 flex flex-col gap-3 bg-[#FFFFFF]">
                  <div className="flex flex-col gap-2 text-[13px]">
                    <div className="flex items-center justify-between text-[#676B75]">
                      <span>Tạm tính</span>
                      <span className="tabular-nums font-medium text-[#242424]">
                        {formatCurrency(subtotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#676B75]">
                      <span>Ưu đãi hạng hội viên (Hệ thống)</span>
                      <span className="tabular-nums font-medium text-[#15803D]">
                        {discountAmount > 0 ? `-${formatCurrency(discountAmount)}` : formatCurrency(0)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2.5 border-t border-[#E5E7EB]">
                      <span className="text-[14px] font-semibold text-[#242424]">Tổng thanh toán</span>
                      <span className="tabular-nums text-[20px] font-bold text-[#242424]">
                        {formatCurrency(finalTotal)}
                      </span>
                    </div>
                  </div>

                  <Button
                    variant="primary"
                    className="w-full h-11 cal-shadow-btn-primary rounded-xl"
                    onClick={handleProceedToCheckout}
                  >
                    Tiến hành thanh toán
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
