"use client";

import React, { useState } from "react";
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Landmark,
  Printer,
  QrCode,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatRupiah } from "@/lib/utils";
import type {
  PaymentMethod,
  ReceiptData,
  TableOverviewDTO,
} from "@/types/pos";

interface PaymentModalProps {
  table: TableOverviewDTO | null;
  open: boolean;
  completedReceipt?: ReceiptData | null;
  onClose: () => void;
  onSuccessPayment: (receipt: ReceiptData) => void;
  onTriggerPrintReceipt: (
    receipt: ReceiptData,
    paperWidth: "58mm" | "80mm"
  ) => void;
}

const METHODS: Array<{
  id: PaymentMethod;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "CASH", label: "Tunai", icon: Banknote },
  { id: "QRIS", label: "QRIS", icon: QrCode },
  { id: "DEBIT_EDC", label: "Debit EDC", icon: CreditCard },
  { id: "TRANSFER", label: "Transfer", icon: Landmark },
];

export function PaymentModal({
  table,
  open,
  completedReceipt: externalReceipt,
  onClose,
  onSuccessPayment,
  onTriggerPrintReceipt,
}: PaymentModalProps) {
  const [internalReceipt, setInternalReceipt] = useState<ReceiptData | null>(
    null
  );
  const completedReceipt = externalReceipt ?? internalReceipt;

  const handleClose = () => {
    setInternalReceipt(null);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
      {open && completedReceipt ? (
        <PaymentReceiptView
          receipt={completedReceipt}
          onClose={handleClose}
          onTriggerPrintReceipt={onTriggerPrintReceipt}
        />
      ) : (
        open &&
        table && (
          <PaymentModalForm
            key={`${table.id}-${table.activeSession?.id ?? "none"}-${
              table.activeSession?.totalAmount ?? 0
            }`}
            table={table}
            onClose={handleClose}
            onCompleted={(receipt) => {
              setInternalReceipt(receipt);
              onSuccessPayment(receipt);
            }}
          />
        )
      )}
    </Dialog>
  );
}

function PaymentReceiptView({
  receipt,
  onClose,
  onTriggerPrintReceipt,
}: {
  receipt: ReceiptData;
  onClose: () => void;
  onTriggerPrintReceipt: (
    receipt: ReceiptData,
    paperWidth: "58mm" | "80mm"
  ) => void;
}) {
  return (
    <>
      <DialogHeader onClose={onClose}>
        Pembayaran Lunas — {receipt.tableName}
      </DialogHeader>

      <DialogBody className="space-y-4">
        <div className="space-y-4 text-center py-2">
          <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-stone-900">
              Tagihan Lunas &amp; Meja Kembali Kosong
            </h3>
            <p className="text-xs text-stone-500 mt-1">
              Bill {receipt.sessionCode} • Metode: {receipt.paymentMethod}
            </p>
          </div>

          <div className="rounded-xl bg-stone-50 border border-stone-200 p-4 text-sm space-y-1.5 text-left">
            <div className="flex justify-between">
              <span className="text-stone-500">Total Tagihan</span>
              <span className="font-bold">
                {formatRupiah(receipt.totalAmount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Dibayar</span>
              <span className="font-bold">
                {formatRupiah(receipt.amountPaid)}
              </span>
            </div>
            {receipt.paymentMethod === "CASH" && (
              <div className="flex justify-between text-emerald-700 font-extrabold pt-1 border-t border-stone-200">
                <span>Kembalian</span>
                <span>{formatRupiah(receipt.changeAmount)}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Button
              variant="outline"
              onClick={() => onTriggerPrintReceipt(receipt, "58mm")}
            >
              <Printer className="h-4 w-4" />
              Cetak Struk 58mm
            </Button>
            <Button onClick={() => onTriggerPrintReceipt(receipt, "80mm")}>
              <Printer className="h-4 w-4" />
              Cetak Struk 80mm
            </Button>
          </div>
        </div>
      </DialogBody>

      <DialogFooter>
        <Button onClick={onClose} className="w-full">
          Selesai
        </Button>
      </DialogFooter>
    </>
  );
}

function PaymentModalForm({
  table,
  onClose,
  onCompleted,
}: {
  table: TableOverviewDTO;
  onClose: () => void;
  onCompleted: (receipt: ReceiptData) => void;
}) {
  const session = table.activeSession ?? null;
  const totalAmount = session?.totalAmount ?? 0;

  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [cashInput, setCashInput] = useState<string>(String(totalAmount));
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const numericCash = Number(cashInput.replace(/\D/g, "") || "0");
  const changeAmount =
    method === "CASH" ? Math.max(0, numericCash - totalAmount) : 0;
  const isCashEnough = method !== "CASH" || numericCash >= totalAmount;

  const quickAmounts = [
    totalAmount,
    Math.ceil(totalAmount / 50000) * 50000,
    100000,
    200000,
  ].filter((val, idx, arr) => val >= totalAmount && arr.indexOf(val) === idx);

  const handlePay = async () => {
    if (!session) return;
    setIsProcessing(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/kasir/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.id,
          method,
          amountPaid: method === "CASH" ? numericCash : totalAmount,
          referenceNumber: method !== "CASH" ? referenceNumber : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Pembayaran gagal.");
      }

      onCompleted(data.receipt);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memproses pembayaran."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <DialogHeader onClose={onClose}>Pembayaran {table.name}</DialogHeader>

      <DialogBody className="space-y-4">
        <div className="rounded-xl bg-stone-900 text-white p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-stone-300">Total Tagihan</p>
                <p className="text-2xl font-black text-amber-400">
                  {formatRupiah(totalAmount)}
                </p>
              </div>
              <span className="text-xs font-mono text-stone-400">
                {session?.sessionCode}
              </span>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                Metode Pembayaran
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {METHODS.map((m) => {
                  const Icon = m.icon;
                  const active = method === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMethod(m.id)}
                      className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border py-3 px-2 text-xs font-bold transition cursor-pointer ${
                        active
                          ? "border-amber-600 bg-amber-50 text-amber-900 ring-2 ring-amber-500/20"
                          : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {method === "CASH" ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
                    Uang Diterima (Tunai)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={cashInput}
                    onChange={(e) => setCashInput(e.target.value)}
                    className="text-lg font-extrabold h-12"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {quickAmounts.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCashInput(String(amt))}
                      className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-100 cursor-pointer"
                    >
                      {amt === totalAmount ? "Uang Pas" : formatRupiah(amt)}
                    </button>
                  ))}
                </div>

                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between">
                  <span className="text-sm font-semibold text-emerald-800">
                    Kembalian
                  </span>
                  <span className="text-xl font-black text-emerald-700">
                    {formatRupiah(changeAmount)}
                  </span>
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
                  Nomor Referensi / Approval Code (Opsional)
                </label>
                <Input
                  type="text"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="Contoh: QRIS-88291 / EDC-BCA-012"
                />
              </div>
            )}

            {errorMsg && (
              <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
                {errorMsg}
              </p>
            )}
      </DialogBody>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Batal
        </Button>
        <Button
          variant="success"
          disabled={!isCashEnough || isProcessing || totalAmount <= 0}
          onClick={handlePay}
        >
          {isProcessing ? "Memproses..." : "Konfirmasi Lunas"}
        </Button>
      </DialogFooter>
    </>
  );
}
