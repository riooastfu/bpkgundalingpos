"use client";

import React, { useState } from "react";
import { Calculator, Lock, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatDateTimeWIB, formatRupiah } from "@/lib/utils";
import type { ShiftDTO } from "@/types/pos";

interface ShiftModalProps {
  shift: ShiftDTO | null;
  open: boolean;
  onClose: () => void;
  onShiftUpdated: (shift: ShiftDTO | null) => void;
}

export function ShiftModal({
  shift,
  open,
  onClose,
  onShiftUpdated,
}: ShiftModalProps) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      {open && (
        <ShiftModalForm
          key={shift?.id ?? "open-new-shift"}
          shift={shift}
          onClose={onClose}
          onShiftUpdated={onShiftUpdated}
        />
      )}
    </Dialog>
  );
}

function ShiftModalForm({
  shift,
  onClose,
  onShiftUpdated,
}: Omit<ShiftModalProps, "open">) {
  const [cashierName, setCashierName] = useState("Kasir Utama");
  const [cashAmount, setCashAmount] = useState(
    shift ? String(shift.openAmount + shift.totalCashPayments) : "500000"
  );
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const expectedCash = shift
    ? shift.openAmount + shift.totalCashPayments
    : 0;
  const numericCash = Number(cashAmount.replace(/\D/g, "") || "0");
  const variance = shift ? numericCash - expectedCash : 0;

  const handleOpenShift = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/kasir/shifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          openAmount: numericCash,
          cashierName,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onShiftUpdated(data.shift);
        onClose();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleCloseShift = async () => {
    if (!shift) return;
    setIsSaving(true);
    try {
      const res = await fetch("/api/kasir/shifts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shiftId: shift.id,
          closeAmount: numericCash,
          notes,
        }),
      });
      if (res.ok) {
        onShiftUpdated(null);
        onClose();
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <DialogHeader onClose={onClose}>
        <div className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-amber-600" />
          <span>
            {shift ? "Rekap & Tutup Shift Kasir" : "Buka Shift Kasir Baru"}
          </span>
        </div>
      </DialogHeader>

      <DialogBody className="space-y-4">
        {!shift ? (
          <>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
                Nama Kasir Bertugas
              </label>
              <Input
                value={cashierName}
                onChange={(e) => setCashierName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
                Modal Awal Laci Kasir (Rp)
              </label>
              <Input
                type="number"
                min={0}
                value={cashAmount}
                onChange={(e) => setCashAmount(e.target.value)}
                className="text-lg font-extrabold"
              />
            </div>
          </>
        ) : (
          <>
            <div className="rounded-xl bg-stone-50 border border-stone-200 p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-stone-500">Kasir</span>
                <span className="font-bold">{shift.cashierName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Mulai Shift</span>
                <span>{formatDateTimeWIB(shift.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Total Transaksi</span>
                <span className="font-bold">{shift.totalTransactions} bill</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-stone-200">
                <span className="text-stone-500">Modal Awal Laci</span>
                <span className="font-semibold">
                  {formatRupiah(shift.openAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Penjualan Tunai</span>
                <span className="font-semibold text-emerald-700">
                  + {formatRupiah(shift.totalCashPayments)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Penjualan Non-Tunai</span>
                <span className="font-semibold text-blue-700">
                  {formatRupiah(shift.totalNonCashPayments)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-stone-200 font-extrabold text-stone-900">
                <span>Ekspektasi Uang Tunai di Laci</span>
                <span>{formatRupiah(expectedCash)}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
                Uang Fisik Aktual di Laci (Rp)
              </label>
              <Input
                type="number"
                min={0}
                value={cashAmount}
                onChange={(e) => setCashAmount(e.target.value)}
                className="text-lg font-extrabold"
              />
              <p
                className={`mt-1.5 text-xs font-bold ${
                  variance === 0
                    ? "text-emerald-700"
                    : variance > 0
                      ? "text-blue-700"
                      : "text-red-600"
                }`}
              >
                Selisih Kas: {variance >= 0 ? "+" : ""}
                {formatRupiah(variance)}
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
                Catatan Tutup Shift (Opsional)
              </label>
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan serah terima shift..."
              />
            </div>
          </>
        )}
      </DialogBody>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Batal
        </Button>
        {shift ? (
          <Button
            variant="destructive"
            disabled={isSaving}
            onClick={handleCloseShift}
          >
            <Lock className="h-4 w-4" />
            {isSaving ? "Menutup..." : "Tutup Shift Sekarang"}
          </Button>
        ) : (
          <Button disabled={isSaving} onClick={handleOpenShift}>
            <Unlock className="h-4 w-4" />
            {isSaving ? "Membuka..." : "Buka Shift"}
          </Button>
        )}
      </DialogFooter>
    </>
  );
}
