import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import { frontDeskApi } from '../services/frontDeskApi';
import type {
  MemberListItem,
  PaymentMethod,
  PosCatalogResponse,
  PosCheckoutReceipt,
  PosPackageItem,
  PosProductItem,
} from '../types';
import {
  FrontDeskPosContext,
  type FrontDeskPosContextValue,
  type PosCartItem,
  type PosCatalogTab,
} from './frontDeskPosContextInstance';

export function FrontDeskPosProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const branchId = user?.branchId;
  const [searchParams] = useSearchParams();
  const preselectedMemberId = searchParams.get('memberId');

  const [catalog, setCatalog] = useState<PosCatalogResponse | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogTick, setCatalogTick] = useState(0);

  const [catalogTab, setCatalogTabState] = useState<PosCatalogTab>('services');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [catalogSearch, setCatalogSearch] = useState<string>('');

  const [memberSearch, setMemberSearch] = useState<string>('');
  const [debouncedMemberSearch, setDebouncedMemberSearch] = useState<string>('');
  const [memberResults, setMemberResults] = useState<MemberListItem[]>([]);
  const [memberSearching, setMemberSearching] = useState<boolean>(false);
  const [selectedMember, setSelectedMember] = useState<MemberListItem | null>(null);

  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tiền mặt');

  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PosCheckoutReceipt | null>(null);

  useEffect(() => {
    let cancelled = false;
    frontDeskApi
      .getPosCatalog(branchId)
      .then((res) => {
        if (!cancelled) {
          setCatalog(res);
          setCatalogError(null);
          setCatalogLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setCatalogError(err instanceof Error ? err.message : 'Không thể tải danh mục POS.');
          setCatalogLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [branchId, catalogTick]);

  useEffect(() => {
    if (!preselectedMemberId) return;
    let cancelled = false;
    frontDeskApi
      .getMemberDetail(preselectedMemberId)
      .then((m) => {
        if (!cancelled) setSelectedMember(m);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [preselectedMemberId]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedMemberSearch(memberSearch), 250);
    return () => window.clearTimeout(timer);
  }, [memberSearch]);

  useEffect(() => {
    if (debouncedMemberSearch.trim().length === 0) {
      return;
    }
    let cancelled = false;
    frontDeskApi
      .listMembers({ search: debouncedMemberSearch, page: 1, pageSize: 6 })
      .then((res) => {
        if (!cancelled) {
          setMemberResults(res.items);
          setMemberSearching(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMemberResults([]);
          setMemberSearching(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedMemberSearch]);

  const setCatalogTab = useCallback((tab: PosCatalogTab) => {
    setCatalogTabState(tab);
    setCategoryFilter('all');
  }, []);

  const handleSetMemberSearch = useCallback((q: string) => {
    setMemberSearch(q);
    if (q.trim().length > 0) {
      setMemberSearching(true);
    } else {
      setMemberResults([]);
      setMemberSearching(false);
    }
  }, []);

  const selectMember = useCallback((member: MemberListItem | null) => {
    setSelectedMember(member);
    setMemberSearch('');
    setMemberResults([]);
    setCheckoutError(null);
  }, []);

  const addPackageToCart = useCallback((pkg: PosPackageItem) => {
    if (pkg.branchStatus === 'Tạm ngừng') return;
    setCheckoutError(null);
    setCart((prev) => {
      const existing = prev.find((i) => i.kind === 'service' && i.id === pkg.packageId);
      if (existing) {
        return prev.map((i) =>
          i.kind === 'service' && i.id === pkg.packageId
            ? { ...i, quantity: i.quantity + 1 }
            : i,
        );
      }
      return [
        ...prev,
        {
          kind: 'service',
          id: pkg.packageId,
          name: pkg.packageName,
          unitPrice: pkg.unitPrice,
          quantity: 1,
        },
      ];
    });
  }, []);

  const addProductToCart = useCallback((prod: PosProductItem) => {
    if (prod.stockQty <= 0) return;
    setCheckoutError(null);
    setCart((prev) => {
      const existing = prev.find((i) => i.kind === 'product' && i.id === prod.productId);
      if (existing) {
        const nextQty = Math.min(prod.stockQty, existing.quantity + 1);
        return prev.map((i) =>
          i.kind === 'product' && i.id === prod.productId ? { ...i, quantity: nextQty } : i,
        );
      }
      return [
        ...prev,
        {
          kind: 'product',
          id: prod.productId,
          name: prod.productName,
          unitPrice: prod.unitPrice,
          quantity: 1,
          maxStock: prod.stockQty,
        },
      ];
    });
  }, []);

  const updateCartQty = useCallback((kind: 'service' | 'product', id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.kind !== kind || item.id !== id) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          if (item.maxStock !== undefined && next > item.maxStock) return item;
          return { ...item, quantity: next };
        })
        .filter((x): x is PosCartItem => x !== null),
    );
  }, []);

  const removeFromCart = useCallback((kind: 'service' | 'product', id: string) => {
    setCart((prev) => prev.filter((item) => !(item.kind === kind && item.id === id)));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setCheckoutError(null);
  }, []);

  const grossTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart],
  );

  const discountAmount = useMemo(() => {
    if (!selectedMember) return 0;
    return Math.round(grossTotal * selectedMember.discountRate);
  }, [grossTotal, selectedMember]);

  const finalTotal = Math.max(0, grossTotal - discountAmount);

  const refreshCatalog = useCallback(() => {
    setCatalogLoading(true);
    setCatalogTick((t) => t + 1);
  }, []);

  const submitCheckout = useCallback(async () => {
    if (!selectedMember) {
      setCheckoutError('Vui lòng chọn hoặc đăng ký hội viên trước khi thanh toán.');
      return;
    }
    if (cart.length === 0) {
      setCheckoutError('Vui lòng thêm ít nhất 1 gói dịch vụ hoặc sản phẩm vào hóa đơn.');
      return;
    }

    setCheckingOut(true);
    setCheckoutError(null);
    try {
      const result = await frontDeskApi.posCheckout({
        branchId,
        memberId: selectedMember.memberId,
        paymentMethod,
        serviceItems: cart
          .filter((i) => i.kind === 'service')
          .map((i) => ({ packageId: i.id, quantity: i.quantity })),
        productItems: cart
          .filter((i) => i.kind === 'product')
          .map((i) => ({ productId: i.id, quantity: i.quantity })),
      });
      setReceipt(result);
      setCart([]);
      refreshCatalog();
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Thanh toán thất bại.');
    } finally {
      setCheckingOut(false);
    }
  }, [branchId, cart, paymentMethod, refreshCatalog, selectedMember]);

  const closeReceipt = useCallback(() => setReceipt(null), []);

  const value = useMemo<FrontDeskPosContextValue>(
    () => ({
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
      setMemberSearch: handleSetMemberSearch,
      memberResults,
      memberSearching,
      selectedMember,
      selectMember,
      cart,
      addPackageToCart,
      addProductToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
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
    }),
    [
      catalog,
      catalogLoading,
      catalogError,
      catalogTab,
      setCatalogTab,
      categoryFilter,
      catalogSearch,
      memberSearch,
      handleSetMemberSearch,
      memberResults,
      memberSearching,
      selectedMember,
      selectMember,
      cart,
      addPackageToCart,
      addProductToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      paymentMethod,
      grossTotal,
      discountAmount,
      finalTotal,
      checkingOut,
      checkoutError,
      receipt,
      closeReceipt,
      submitCheckout,
      refreshCatalog,
    ],
  );

  return (
    <FrontDeskPosContext.Provider value={value}>{children}</FrontDeskPosContext.Provider>
  );
}
