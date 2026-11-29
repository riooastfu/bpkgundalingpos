"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  cartKey: string; // productId + normalized notes so identical items with different notes stay separate
  productId: string;
  name: string;
  price: number;
  imageUrl: string | null;
  quantity: number;
  notes: string;
}

interface CartState {
  tableNumber: string | null;
  items: CartItem[];
  setTableNumber: (tableNumber: string) => void;
  addItem: (item: Omit<CartItem, "cartKey" | "quantity">, quantity?: number) => void;
  updateQuantity: (cartKey: string, delta: number) => void;
  updateNotes: (cartKey: string, notes: string) => void;
  removeItem: (cartKey: string) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getTotalPrice: () => number;
}

function buildCartKey(productId: string, notes: string): string {
  return `${productId}::${notes.trim().toLowerCase()}`;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      tableNumber: null,
      items: [],

      setTableNumber: (tableNumber) => {
        const current = get().tableNumber;
        // Reset cart if customer switches to a different table QR
        if (current && current !== tableNumber) {
          set({ tableNumber, items: [] });
        } else {
          set({ tableNumber });
        }
      },

      addItem: (item, quantity = 1) => {
        const cleanNotes = item.notes.trim();
        const cartKey = buildCartKey(item.productId, cleanNotes);
        const existing = get().items.find((i) => i.cartKey === cartKey);

        if (existing) {
          set({
            items: get().items.map((i) =>
              i.cartKey === cartKey
                ? { ...i, quantity: i.quantity + quantity }
                : i
            ),
          });
        } else {
          set({
            items: [
              ...get().items,
              {
                ...item,
                notes: cleanNotes,
                cartKey,
                quantity,
              },
            ],
          });
        }
      },

      updateQuantity: (cartKey, delta) => {
        set({
          items: get()
            .items.map((i) =>
              i.cartKey === cartKey ? { ...i, quantity: i.quantity + delta } : i
            )
            .filter((i) => i.quantity > 0),
        });
      },

      updateNotes: (cartKey, notes) => {
        const cleanNotes = notes.trim();
        set({
          items: get().items.map((i) =>
            i.cartKey === cartKey
              ? { ...i, notes: cleanNotes, cartKey: buildCartKey(i.productId, cleanNotes) }
              : i
          ),
        });
      },

      removeItem: (cartKey) => {
        set({ items: get().items.filter((i) => i.cartKey !== cartKey) });
      },

      clearCart: () => set({ items: [] }),

      getTotalItems: () =>
        get().items.reduce((acc, item) => acc + item.quantity, 0),

      getTotalPrice: () =>
        get().items.reduce((acc, item) => acc + item.price * item.quantity, 0),
    }),
    {
      name: "bpk-gundaling-cart",
      partialize: (state) => ({
        tableNumber: state.tableNumber,
        items: state.items,
      }),
    }
  )
);
