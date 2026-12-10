export interface MemberCartItem {
  kind: 'package' | 'product';
  id: string;
  name: string;
  price: number;
  qty: number;
}

export interface MemberCartState {
  branchId: string;
  branchName: string;
  items: MemberCartItem[];
}

const CART_STORAGE_KEY = 'fitnesslife.member.cart';

export const memberCartStorage = {
  getCart(): MemberCartState {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return { branchId: 'CN01', branchName: 'Chi nhánh CN01', items: [] };
      const parsed = JSON.parse(raw) as Partial<MemberCartState>;
      return {
        branchId: typeof parsed.branchId === 'string' && parsed.branchId ? parsed.branchId : 'CN01',
        branchName: typeof parsed.branchName === 'string' && parsed.branchName ? parsed.branchName : 'Chi nhánh CN01',
        items: Array.isArray(parsed.items) ? parsed.items : [],
      };
    } catch {
      return { branchId: 'CN01', branchName: 'Chi nhánh CN01', items: [] };
    }
  },

  setCart(state: MemberCartState): void {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  },

  clearItems(): void {
    const current = this.getCart();
    this.setCart({ ...current, items: [] });
  },
};

