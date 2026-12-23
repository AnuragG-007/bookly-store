import { create } from "zustand";

interface CartState {
  /** Mirrors the item count from the DRF cart — kept separate from full cart
   *  data (which lives in React Query) so the header badge can render
   *  instantly without waiting on a cart fetch. */
  cartCount: number;
  isCartOpen: boolean;
  setCartCount: (count: number) => void;
  incrementCartCount: (by?: number) => void;
  decrementCartCount: (by?: number) => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
}

export const useCartStore = create<CartState>((set) => ({
  cartCount: 0,
  isCartOpen: false,

  setCartCount: (count) => set({ cartCount: Math.max(0, count) }),

  incrementCartCount: (by = 1) =>
    set((state) => ({ cartCount: state.cartCount + by })),

  decrementCartCount: (by = 1) =>
    set((state) => ({ cartCount: Math.max(0, state.cartCount - by) })),

  openCart: () => set({ isCartOpen: true }),
  closeCart: () => set({ isCartOpen: false }),
  toggleCart: () => set((state) => ({ isCartOpen: !state.isCartOpen })),
}));
