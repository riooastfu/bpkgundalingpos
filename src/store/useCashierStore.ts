"use client";

import { create } from "zustand";
import type { ShiftDTO } from "@/types/pos";

export interface ManualOrderDraftItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  notes: string;
}

interface CashierState {
  selectedTableId: string | null;
  activeShift: ShiftDTO | null;
  soundEnabled: boolean;
  statusFilter: "ALL" | "NEW_ORDER" | "OPEN_BILL" | "EMPTY";
  manualDraftItems: ManualOrderDraftItem[];

  setSelectedTableId: (id: string | null) => void;
  setActiveShift: (shift: ShiftDTO | null) => void;
  toggleSound: () => void;
  setStatusFilter: (filter: CashierState["statusFilter"]) => void;

  addManualDraftItem: (item: Omit<ManualOrderDraftItem, "quantity">) => void;
  updateManualDraftQty: (productId: string, notes: string, delta: number) => void;
  clearManualDraft: () => void;
}

export const useCashierStore = create<CashierState>((set, get) => ({
  selectedTableId: null,
  activeShift: null,
  soundEnabled: true,
  statusFilter: "ALL",
  manualDraftItems: [],

  setSelectedTableId: (id) => set({ selectedTableId: id }),
  setActiveShift: (shift) => set({ activeShift: shift }),
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  setStatusFilter: (statusFilter) => set({ statusFilter }),

  addManualDraftItem: (item) => {
    const cleanNotes = item.notes.trim();
    const existing = get().manualDraftItems.find(
      (d) => d.productId === item.productId && d.notes === cleanNotes
    );
    if (existing) {
      set({
        manualDraftItems: get().manualDraftItems.map((d) =>
          d.productId === item.productId && d.notes === cleanNotes
            ? { ...d, quantity: d.quantity + 1 }
            : d
        ),
      });
    } else {
      set({
        manualDraftItems: [
          ...get().manualDraftItems,
          { ...item, notes: cleanNotes, quantity: 1 },
        ],
      });
    }
  },

  updateManualDraftQty: (productId, notes, delta) => {
    set({
      manualDraftItems: get()
        .manualDraftItems.map((d) =>
          d.productId === productId && d.notes === notes
            ? { ...d, quantity: d.quantity + delta }
            : d
        )
        .filter((d) => d.quantity > 0),
    });
  },

  clearManualDraft: () => set({ manualDraftItems: [] }),
}));
