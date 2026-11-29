"use client";

import React, { useState } from "react";
import { Minus, Plus, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { formatRupiah } from "@/lib/utils";
import type { ProductDTO } from "@/types/pos";

interface ProductNoteModalProps {
  product: ProductDTO | null;
  open: boolean;
  onClose: () => void;
  onConfirm: (product: ProductDTO, quantity: number, notes: string) => void;
}

export function ProductNoteModal({
  product,
  open,
  onClose,
  onConfirm,
}: ProductNoteModalProps) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      {open && product && (
        <ProductNoteForm
          key={product.id}
          product={product}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      )}
    </Dialog>
  );
}

function ProductNoteForm({
  product,
  onClose,
  onConfirm,
}: {
  product: ProductDTO;
  onClose: () => void;
  onConfirm: (product: ProductDTO, quantity: number, notes: string) => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const [selectedPresets, setSelectedPresets] = useState<string[]>([]);
  const [customNote, setCustomNote] = useState("");

  const presets = product.notePresets ?? [];

  const togglePreset = (preset: string) => {
    setSelectedPresets((prev) =>
      prev.includes(preset)
        ? prev.filter((p) => p !== preset)
        : [...prev, preset]
    );
  };

  const handleSubmit = () => {
    const combinedNotes = [...selectedPresets, customNote.trim()]
      .filter(Boolean)
      .join(", ");

    onConfirm(product, quantity, combinedNotes);
    onClose();
  };

  return (
    <>
      <DialogHeader onClose={onClose}>
        <div className="flex items-center gap-2">
          <Utensils className="h-4 w-4 text-amber-600" />
          <span>Detail Menu</span>
        </div>
      </DialogHeader>

      <DialogBody className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h4 className="text-lg font-bold text-stone-900">{product.name}</h4>
            {product.description && (
              <p className="mt-1 text-sm text-stone-500 leading-relaxed">
                {product.description}
              </p>
            )}
          </div>
          <Badge variant="warning" className="shrink-0 text-sm px-3 py-1">
            {formatRupiah(product.price)}
          </Badge>
        </div>

        {presets.length > 0 && (
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              Pilihan Catatan Cepat
            </p>
            <div className="flex flex-wrap gap-2">
              {presets.map((preset) => {
                const active = selectedPresets.includes(preset);
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => togglePreset(preset)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition-all cursor-pointer ${
                      active
                        ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                        : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor="custom-item-note"
            className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5"
          >
            Catatan Tambahan (Opsional)
          </label>
          <textarea
            id="custom-item-note"
            rows={2}
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="Contoh: Sambal dipisah, nasi setengah porsi..."
            className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
          />
        </div>

        <div className="flex items-center justify-between rounded-xl bg-stone-50 px-4 py-3 border border-stone-200">
          <span className="text-sm font-semibold text-stone-700">Jumlah Porsi</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="h-8 w-8 rounded-full border border-stone-300 bg-white flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
              aria-label="Kurangi jumlah"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-6 text-center font-bold text-stone-900">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="h-8 w-8 rounded-full bg-amber-600 text-white flex items-center justify-center hover:bg-amber-700 cursor-pointer"
              aria-label="Tambah jumlah"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </DialogBody>

      <DialogFooter className="justify-between">
        <div>
          <p className="text-[11px] text-stone-500">Subtotal</p>
          <p className="text-base font-extrabold text-stone-900">
            {formatRupiah(product.price * quantity)}
          </p>
        </div>
        <Button size="lg" onClick={handleSubmit} className="min-w-[170px]">
          Tambah ke Keranjang
        </Button>
      </DialogFooter>
    </>
  );
}
