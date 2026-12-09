import { createContext, useContext } from 'react';
import type {
  MemberListItem,
  PaymentMethod,
  PosCatalogResponse,
  PosCheckoutReceipt,
  PosPackageItem,
  PosProductItem,
} from '../types';

export type PosCatalogTab = 'services' | 'products';

export interface PosCartItem {
  kind: 'service' | 'product';
  id: string;
  name: string;
  unitPrice: number;
  quantity: number;
  maxStock?: number;
}

export interface FrontDeskPosContextValue {
  catalog: PosCatalogResponse | null;
  catalogLoading: boolean;
  catalogError: string | null;

  catalogTab: PosCatalogTab;
  setCatalogTab: (tab: PosCatalogTab) => void;
  categoryFilter: string;
  setCategoryFilter: (cat: string) => void;
  catalogSearch: string;
  setCatalogSearch: (q: string) => void;

  memberSearch: string;
  setMemberSearch: (q: string) => void;
  memberResults: MemberListItem[];
  memberSearching: boolean;
  selectedMember: MemberListItem | null;
  selectMember: (member: MemberListItem | null) => void;

  cart: PosCartItem[];
  addPackageToCart: (pkg: PosPackageItem) => void;
  addProductToCart: (prod: PosProductItem) => void;
  updateCartQty: (kind: 'service' | 'product', id: string, delta: number) => void;
  removeFromCart: (kind: 'service' | 'product', id: string) => void;
  clearCart: () => void;

  paymentMethod: PaymentMethod;
  setPaymentMethod: (m: PaymentMethod) => void;

  grossTotal: number;
  discountAmount: number;
  finalTotal: number;

  checkingOut: boolean;
  checkoutError: string | null;
  receipt: PosCheckoutReceipt | null;
  closeReceipt: () => void;
  submitCheckout: () => Promise<void>;
  refreshCatalog: () => void;
}

export const FrontDeskPosContext = createContext<FrontDeskPosContextValue | null>(null);

export function useFrontDeskPos(): FrontDeskPosContextValue {
  const ctx = useContext(FrontDeskPosContext);
  if (!ctx) {
    throw new Error('useFrontDeskPos must be used within FrontDeskPosProvider');
  }
  return ctx;
}
