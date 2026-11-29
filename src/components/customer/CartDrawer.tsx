"use client";

import React, { useState } from "react";
import { Minus, Plus, Send, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { formatRupiah } from "@/lib/utils";
import { useCartStore } from "@/store/useCartStore";

interface CartDrawerProps {
  tableNumber: string;
  tableName: string;
  open: boolean;
  onClose: () => void;
  onSubmitOrder: (orderNotes: string) => Promise<void>;
  isSubmitting: boolean;
}

export function CartDrawer({
  tableNumber,
  tableName,
  open,
  onClose,
  onSubmitOrder,
  isSubmitting,
}: CartDrawerProps) {
  const { items, updateQuantity, removeItem, getTotalPrice } = useCartStore();
  const [orderNotes, setOrderNotes] = useState("");
  const totalPrice = getTotalPrice();

  const handleCheckout = async () => {
    await onSubmitOrder(orderNotes);
    setOrderNotes("");
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogHeader onClose={onClose}>
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5 text-amber-600" />
          <div>
            <p className="text-base font-bold leading-none">Keranjang Pesanan</p>
            <p className="text-xs font-medium text-stone-500 mt-1">
              {tableName} (No. {tableNumber}) • Dine-In
            </p>
          </div>
        </div>
      </DialogHeader>

      <DialogBody className="space-y-3">
        {items.length === 0 ? (
          <div className="py-10 text-center text-stone-500 text-sm">
            Keranjang masih kosong. Silakan pilih menu terlebih dahulu.
          </div>
        ) : (
          <>
            <div className="divide-y divide-stone-100">
              {items.map((item) => (
                <div key={item.cartKey} className="py-3 flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-stone-900">
                      {item.name}
                    </p>
                    <p className="text-xs text-amber-700 font-semibold mt-0.5">
                      {formatRupiah(item.price)}
                    </p>
                    {item.notes && (
                      <p className="mt-1 inline-block rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900 border border-amber-200/70">
                        Catatan: {item.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.cartKey, -1)}
                      className="h-7 w-7 rounded-full border border-stone-200 flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                      aria-label="Kurangi"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-5 text-center text-sm font-bold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.cartKey, 1)}
                      className="h-7 w-7 rounded-full bg-amber-600 text-white flex items-center justify-center hover:bg-amber-700 cursor-pointer"
                      aria-label="Tambah"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.cartKey)}
                      className="ml-1 p-1.5 text-stone-400 hover:text-red-600 cursor-pointer"
                      aria-label="Hapus item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-stone-100">
              <label
                htmlFor="order-notes-general"
                className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5"
              >
                Catatan Tambahan Untuk Dapur (Opsional)
              </label>
              <input
                id="order-notes-general"
                type="text"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Contoh: Tolong makanan keluar bersamaan"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="rounded-xl bg-amber-50/80 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
              Pesanan akan langsung dikirim ke dapur & digabungkan ke tagihan{" "}
              <strong>{tableName}</strong>. Pembayaran dilakukan di kasir setelah
              selesai makan.
            </div>
          </>
        )}
      </DialogBody>

      {items.length > 0 && (
        <DialogFooter className="justify-between">
          <div>
            <p className="text-[11px] text-stone-500">Total Pesanan Ini</p>
            <p className="text-lg font-extrabold text-stone-900">
              {formatRupiah(totalPrice)}
            </p>
          </div>
          <Button
            size="lg"
            disabled={isSubmitting}
            onClick={handleCheckout}
            className="min-w-[175px]"
          >
            <Send className="h-4 w-4" />
            {isSubmitting ? "Mengirim..." : "Pesan Sekarang"}
          </Button>
        </DialogFooter>
      )}
    </Dialog>
  );
}
