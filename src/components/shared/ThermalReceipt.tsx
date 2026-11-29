"use client";

import React from "react";
import { QRCodeSVG } from "qrcode.react";
import { formatDateTimeWIB, formatRupiah } from "@/lib/utils";
import type { OrderDTO, ReceiptData } from "@/types/pos";

interface ThermalReceiptProps {
  mode: "RECEIPT" | "KITCHEN" | "SESSION_QR";
  paperWidth?: "58mm" | "80mm";
  receipt?: ReceiptData | null;
  kitchenOrder?: {
    tableNumber: string;
    tableName: string;
    order: OrderDTO;
  } | null;
  sessionQr?: {
    tableNumber: string;
    tableName: string;
    sessionCode: string;
    qrUrl: string;
  } | null;
}

export function ThermalReceipt({
  mode,
  paperWidth = "80mm",
  receipt,
  kitchenOrder,
  sessionQr,
}: ThermalReceiptProps) {
  if (mode === "RECEIPT" && !receipt) return null;
  if (mode === "KITCHEN" && !kitchenOrder) return null;
  if (mode === "SESSION_QR" && !sessionQr) return null;

  return (
    <div
      id="thermal-print-area"
      className={`hidden print:block font-mono text-black bg-white ${
        paperWidth === "58mm" ? "paper-58mm" : ""
      }`}
    >
      {mode === "RECEIPT" && receipt && (
        <div>
          <div className="text-center border-b border-dashed border-black pb-2 mb-2">
            <div className="font-bold text-sm uppercase">
              {receipt.restaurantName}
            </div>
            <div className="text-[10px]">{receipt.restaurantAddress}</div>
            <div className="text-[10px]">Telp: {receipt.restaurantPhone}</div>
          </div>

          <div className="text-[11px] space-y-0.5 border-b border-dashed border-black pb-2 mb-2">
            <div className="flex justify-between">
              <span>No. Bill:</span>
              <span>{receipt.sessionCode}</span>
            </div>
            <div className="flex justify-between">
              <span>Meja:</span>
              <span className="font-bold">{receipt.tableName} (Dine-In)</span>
            </div>
            <div className="flex justify-between">
              <span>Kasir:</span>
              <span>{receipt.cashierName}</span>
            </div>
            <div className="flex justify-between">
              <span>Waktu:</span>
              <span>{formatDateTimeWIB(receipt.paidAt)}</span>
            </div>
          </div>

          <div className="space-y-1.5 border-b border-dashed border-black pb-2 mb-2">
            {receipt.items.map((item, idx) => (
              <div key={idx}>
                <div className="font-bold">{item.name}</div>
                <div className="flex justify-between text-[11px]">
                  <span>
                    {item.quantity} x {formatRupiah(item.unitPrice)}
                  </span>
                  <span>{formatRupiah(item.subtotal)}</span>
                </div>
                {item.notes && (
                  <div className="text-[10px] italic">Cat: {item.notes}</div>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-1 text-[11px] border-b border-dashed border-black pb-2 mb-2">
            <div className="flex justify-between font-bold text-xs">
              <span>TOTAL</span>
              <span>{formatRupiah(receipt.totalAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span>Metode ({receipt.paymentMethod})</span>
              <span>{formatRupiah(receipt.amountPaid)}</span>
            </div>
            {receipt.paymentMethod === "CASH" && (
              <div className="flex justify-between font-bold">
                <span>KEMBALI</span>
                <span>{formatRupiah(receipt.changeAmount)}</span>
              </div>
            )}
            {receipt.referenceNumber && (
              <div className="flex justify-between text-[10px]">
                <span>Ref:</span>
                <span>{receipt.referenceNumber}</span>
              </div>
            )}
          </div>

          <div className="text-center text-[10px] pt-1">
            <div className="font-bold">TERIMA KASIH</div>
            <div>Selamat Menikmati Hidangan Kami</div>
            <div>-- BPK Gundaling Medan --</div>
          </div>
        </div>
      )}

      {mode === "KITCHEN" && kitchenOrder && (
        <div>
          <div className="text-center border-b-2 border-black pb-2 mb-2">
            <div className="font-bold text-sm">TIKET DAPUR (KOT)</div>
            <div className="font-bold text-base mt-0.5">
              MEJA {kitchenOrder.tableNumber}
            </div>
            <div className="text-[10px]">
              {kitchenOrder.order.orderNumber} •{" "}
              {formatDateTimeWIB(kitchenOrder.order.createdAt)}
            </div>
          </div>

          <div className="space-y-2 border-b border-dashed border-black pb-2 mb-2">
            {kitchenOrder.order.items
              .filter((item) => item.status === "ACTIVE")
              .map((item) => (
                <div key={item.id} className="border-b border-dotted border-black pb-1">
                  <div className="flex justify-between font-bold text-xs">
                    <span>{item.quantity}x {item.productName}</span>
                  </div>
                  {item.notes && (
                    <div className="text-[11px] font-bold">
                      &gt;&gt; {item.notes}
                    </div>
                  )}
                </div>
              ))}
          </div>

          {kitchenOrder.order.notes && (
            <div className="text-[11px] font-bold mb-2">
              Catatan Order: {kitchenOrder.order.notes}
            </div>
          )}

          <div className="text-center text-[10px]">
            Sumber: {kitchenOrder.order.source === "QR_CUSTOMER" ? "Self-Order QR" : "Input Kasir"}
          </div>
        </div>
      )}

      {mode === "SESSION_QR" && sessionQr && (
        <div className="text-center">
          <div className="border-b border-dashed border-black pb-2 mb-2">
            <div className="font-bold text-sm uppercase">
              BPK Gundaling Medan
            </div>
            <div className="text-[10px]">SCAN QR UNTUK PESAN MENU</div>
          </div>

          <div className="font-bold text-base mb-1">
            {sessionQr.tableName} (Dine-In)
          </div>
          <div className="text-[10px] mb-2">Bill: {sessionQr.sessionCode}</div>

          <div className="flex justify-center my-2 bg-white p-1">
            <QRCodeSVG
              value={sessionQr.qrUrl}
              size={paperWidth === "58mm" ? 136 : 168}
              level="M"
            />
          </div>

          <div className="border-t border-dashed border-black pt-2 mt-2 text-[10px] space-y-0.5">
            <div className="font-bold">1. Scan QR dengan kamera HP</div>
            <div>2. Pilih menu &amp; klik Pesan Sekarang</div>
            <div>3. Bayar di kasir setelah makan</div>
          </div>
        </div>
      )}
    </div>
  );
}
