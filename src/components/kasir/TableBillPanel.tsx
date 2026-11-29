"use client";

import React, { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  ChefHat,
  CreditCard,
  Lock,
  Minus,
  Plus,
  PlusCircle,
  Printer,
  QrCode,
  Receipt,
  Trash2,
  Utensils,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatRupiah, formatTimeWIB } from "@/lib/utils";
import type { OrderDTO, OrderStatus, TableOverviewDTO } from "@/types/pos";

interface TableBillPanelProps {
  table: TableOverviewDTO | null;
  onOpenManualOrder: () => void;
  onOpenPayment: () => void;
  onOpenSession: () => Promise<void>;
  onCloseSession: (sessionId: string) => Promise<void>;
  onPrintSessionQr: (paperWidth: "58mm" | "80mm") => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onUpdateItemQty: (itemId: string, newQty: number) => Promise<void>;
  onPrintKitchenTicket: (order: OrderDTO) => void;
  isMutating: boolean;
}

export function TableBillPanel({
  table,
  onOpenManualOrder,
  onOpenPayment,
  onOpenSession,
  onCloseSession,
  onPrintSessionQr,
  onUpdateOrderStatus,
  onUpdateItemQty,
  onPrintKitchenTicket,
  isMutating,
}: TableBillPanelProps) {
  const [showQrBox, setShowQrBox] = useState(false);
  if (!table) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center h-full flex flex-col items-center justify-center">
        <Receipt className="h-10 w-10 text-stone-300 mb-3" />
        <p className="font-bold text-stone-800">Pilih Meja</p>
        <p className="mt-1 text-sm text-stone-500 max-w-xs">
          Klik salah satu meja di sebelah kiri untuk melihat tagihan, mengedit
          item, atau memproses pembayaran.
        </p>
      </div>
    );
  }

  const session = table.activeSession;
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const sessionQrUrl = session?.sessionToken
    ? `${origin}/meja/${session.sessionToken}`
    : "";

  return (
    <div className="rounded-2xl border border-stone-200 bg-white shadow-xs flex flex-col h-full overflow-hidden">
      {/* Header Meja */}
      <div className="border-b border-stone-200 bg-stone-900 text-white px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold">{table.name}</h2>
              {session ? (
                <Badge variant="warning">{session.sessionCode}</Badge>
              ) : (
                <Badge variant="success">Kosong</Badge>
              )}
            </div>
            <p className="text-xs text-stone-300 mt-0.5">
              Kapasitas {table.capacity} orang •{" "}
              {session?.sessionToken
                ? `Token Sesi: ${session.sessionToken}`
                : "Belum ada sesi aktif"}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {session && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowQrBox((v) => !v)}
                  className="border-stone-700 bg-stone-800 text-stone-100 hover:bg-stone-700"
                >
                  <QrCode className="h-4 w-4" />
                  QR Sesi
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  disabled={isMutating}
                  onClick={() => {
                    if (
                      session.totalAmount > 0 &&
                      !window.confirm(
                        `Tutup sesi ${table.name} secara manual? Tagihan belum dibayar akan dibatalkan.`
                      )
                    ) {
                      return;
                    }
                    onCloseSession(session.id);
                  }}
                >
                  <Lock className="h-3.5 w-3.5" />
                  Tutup Sesi
                </Button>
              </>
            )}
            <Button
              size="sm"
              onClick={onOpenManualOrder}
              className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold"
            >
              <PlusCircle className="h-4 w-4" />
              Input Manual
            </Button>
          </div>
        </div>
      </div>

      {/* Isi Open Bill */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {session && (showQrBox || session.orders.length === 0) && sessionQrUrl && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-center space-y-3">
            <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-900">
              <QrCode className="h-4 w-4 text-amber-700" />
              QR Sesi Aktif — {table.name}
            </div>
            <div className="inline-block rounded-xl bg-white p-3 border border-amber-200 shadow-2xs">
              <QRCodeSVG value={sessionQrUrl} size={136} level="M" />
            </div>
            <p className="text-[11px] font-mono text-stone-600 break-all">
              {sessionQrUrl}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => onPrintSessionQr("58mm")}
              >
                <Printer className="h-3.5 w-3.5" />
                Cetak QR 58mm
              </Button>
              <Button size="sm" onClick={() => onPrintSessionQr("80mm")}>
                <Printer className="h-3.5 w-3.5" />
                Cetak QR 80mm
              </Button>
            </div>
          </div>
        )}

        {!session ? (
          <div className="py-10 text-center space-y-3">
            <Utensils className="h-10 w-10 text-stone-300 mx-auto" />
            <div>
              <p className="font-bold text-stone-700">Meja Sedang Kosong</p>
              <p className="mt-1 text-xs text-stone-500 max-w-xs mx-auto">
                Klik <strong>Buka Meja &amp; Buat QR</strong> saat pelanggan
                duduk untuk mencetak QR unik sesi ini lewat printer thermal.
              </p>
            </div>
            <Button
              disabled={isMutating || !table.isActive}
              onClick={onOpenSession}
              className="mx-auto"
            >
              <QrCode className="h-4 w-4" />
              Buka Meja &amp; Buat QR Sesi
            </Button>
          </div>
        ) : session.orders.length === 0 ? (
          <div className="py-4 text-center text-xs text-stone-500">
            Menunggu pelanggan scan QR di atas untuk mengirim pesanan pertama.
          </div>
        ) : (
          session.orders.map((order, idx) => {
            const batchNumber = session.orders.length - idx;
            const activeItems = order.items.filter((i) => i.status === "ACTIVE");

            return (
              <div
                key={order.id}
                className={`rounded-xl border p-3.5 ${
                  order.status === "PENDING"
                    ? "border-red-300 bg-red-50/40"
                    : "border-stone-200 bg-stone-50/40"
                }`}
              >
                {/* Order Header */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-200/70">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-stone-900">
                        Batch #{batchNumber} ({order.orderNumber})
                      </span>
                      <span className="inline-flex items-center gap-1 rounded bg-stone-200/70 px-1.5 py-0.5 text-[10px] font-bold text-stone-700">
                        {order.source === "QR_CUSTOMER" ? (
                          <>
                            <QrCode className="h-2.5 w-2.5" /> QR
                          </>
                        ) : (
                          "Kasir"
                        )}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      Masuk pukul {formatTimeWIB(order.createdAt)} WIB
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPrintKitchenTicket(order)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-bold text-stone-700 hover:bg-stone-100 cursor-pointer"
                      title="Cetak Tiket Dapur (KOT)"
                    >
                      <Printer className="h-3 w-3" />
                      KOT
                    </button>

                    {order.status === "PENDING" && (
                      <Button
                        size="sm"
                        disabled={isMutating}
                        onClick={() =>
                          onUpdateOrderStatus(order.id, "PROCESSING")
                        }
                        className="h-7 text-[11px] px-2.5"
                      >
                        <ChefHat className="h-3 w-3" />
                        Proses
                      </Button>
                    )}

                    {order.status === "PROCESSING" && (
                      <Button
                        size="sm"
                        variant="success"
                        disabled={isMutating}
                        onClick={() => onUpdateOrderStatus(order.id, "SERVED")}
                        className="h-7 text-[11px] px-2.5"
                      >
                        <Check className="h-3 w-3" />
                        Sajikan
                      </Button>
                    )}

                    {order.status === "SERVED" && (
                      <Badge variant="success">Disajikan</Badge>
                    )}
                  </div>
                </div>

                {/* Items */}
                <div className="mt-2.5 space-y-2">
                  {activeItems.length === 0 ? (
                    <p className="text-xs italic text-stone-400">
                      Semua item pada batch ini dibatalkan.
                    </p>
                  ) : (
                    activeItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 text-sm bg-white rounded-lg px-2.5 py-2 border border-stone-200/70"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-stone-900 truncate">
                            {item.productName}
                          </p>
                          <p className="text-[11px] text-stone-500">
                            @ {formatRupiah(item.unitPrice)}
                            {item.notes ? ` • Cat: ${item.notes}` : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() =>
                              onUpdateItemQty(item.id, item.quantity - 1)
                            }
                            className="h-6 w-6 rounded border border-stone-200 flex items-center justify-center text-stone-600 hover:bg-stone-100 cursor-pointer"
                            aria-label="Kurangi item"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center text-xs font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() =>
                              onUpdateItemQty(item.id, item.quantity + 1)
                            }
                            className="h-6 w-6 rounded border border-stone-200 flex items-center justify-center text-stone-600 hover:bg-stone-100 cursor-pointer"
                            aria-label="Tambah item"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => onUpdateItemQty(item.id, 0)}
                            className="ml-1 p-1 text-stone-400 hover:text-red-600 cursor-pointer"
                            title="Hapus item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="w-20 text-right font-bold text-xs text-stone-800 shrink-0">
                          {formatRupiah(item.subtotal)}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {order.notes && (
                  <p className="mt-2 text-xs text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200/60">
                    Catatan Order: {order.notes}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer Total & Checkout */}
      {session && (
        <div className="border-t border-stone-200 bg-stone-50 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-stone-600">
              Total Tagihan {table.name}
            </span>
            <span className="text-2xl font-black text-stone-900">
              {formatRupiah(session.totalAmount)}
            </span>
          </div>

          <Button
            size="lg"
            variant="success"
            className="w-full"
            disabled={session.totalAmount <= 0 || isMutating}
            onClick={onOpenPayment}
          >
            <CreditCard className="h-5 w-5" />
            Proses Pembayaran &amp; Cetak Struk
          </Button>
        </div>
      )}
    </div>
  );
}
