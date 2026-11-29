"use client";

import React, { useState } from "react";
import { Minus, Plus, Search, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { formatRupiah } from "@/lib/utils";
import { useCashierStore } from "@/store/useCashierStore";
import type { ProductDTO, TableOverviewDTO } from "@/types/pos";

interface ManualOrderModalProps {
  table: TableOverviewDTO | null;
  products: ProductDTO[];
  open: boolean;
  onClose: () => void;
  onOrderCreated: () => Promise<void>;
}

export function ManualOrderModal({
  table,
  products,
  open,
  onClose,
  onOrderCreated,
}: ManualOrderModalProps) {
  const {
    manualDraftItems,
    addManualDraftItem,
    updateManualDraftQty,
    clearManualDraft,
  } = useCashierStore();
  const [search, setSearch] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!table) return null;

  const filtered = products.filter(
    (p) =>
      p.isAvailable &&
      p.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const draftTotal = manualDraftItems.reduce(
    (sum, i) => sum + i.price * i.quantity,
    0
  );

  const handleSubmit = async () => {
    if (manualDraftItems.length === 0) return;
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/kasir/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableNumber: table.tableNumber,
          items: manualDraftItems.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            notes: i.notes,
          })),
        }),
      });
      if (!res.ok) throw new Error("Gagal menyimpan pesanan manual.");
      clearManualDraft();
      await onOrderCreated();
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogHeader onClose={onClose}>
        Input Pesanan Manual — {table.name}
      </DialogHeader>

      <DialogBody className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari menu untuk ditambahkan..."
            className="w-full rounded-xl border border-stone-200 pl-9 pr-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="max-h-56 overflow-y-auto divide-y divide-stone-100 border border-stone-200 rounded-xl">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between px-3 py-2.5 hover:bg-stone-50"
            >
              <div>
                <p className="text-sm font-semibold text-stone-900">{p.name}</p>
                <p className="text-xs text-amber-700 font-semibold">
                  {formatRupiah(p.price)}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  addManualDraftItem({
                    productId: p.id,
                    name: p.name,
                    price: p.price,
                    notes: "",
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah
              </Button>
            </div>
          ))}
        </div>

        {manualDraftItems.length > 0 && (
          <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
              Item Dipilih ({manualDraftItems.length})
            </p>
            {manualDraftItems.map((d) => (
              <div
                key={`${d.productId}-${d.notes}`}
                className="flex items-center justify-between text-sm"
              >
                <span className="font-medium text-stone-800">{d.name}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateManualDraftQty(d.productId, d.notes, -1)
                    }
                    className="h-6 w-6 rounded border border-stone-300 bg-white flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-5 text-center font-bold">{d.quantity}</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateManualDraftQty(d.productId, d.notes, 1)
                    }
                    className="h-6 w-6 rounded bg-amber-600 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogBody>

      <DialogFooter className="justify-between">
        <div>
          <p className="text-[11px] text-stone-500">Subtotal Tambahan</p>
          <p className="text-base font-extrabold text-stone-900">
            {formatRupiah(draftTotal)}
          </p>
        </div>
        <Button
          disabled={manualDraftItems.length === 0 || isSubmitting}
          onClick={handleSubmit}
        >
          <Send className="h-4 w-4" />
          {isSubmitting ? "Menyimpan..." : `Kirim ke ${table.name}`}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
