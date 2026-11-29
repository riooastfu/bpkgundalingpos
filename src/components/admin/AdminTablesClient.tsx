"use client";

import React, { useState } from "react";
import Link from "next/link";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import {
  Download,
  ExternalLink,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { TableOverviewDTO } from "@/types/pos";

export function AdminTablesClient({
  initialTables,
}: {
  initialTables: TableOverviewDTO[];
}) {
  const [tables, setTables] = useState<TableOverviewDTO[]>(initialTables);
  const [tableNumber, setTableNumber] = useState("");
  const [tableName, setTableName] = useState("");
  const [capacity, setCapacity] = useState("4");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [printSingleId, setPrintSingleId] = useState<string | null>(null);

  const baseUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const refreshTables = async () => {
    const res = await fetch("/api/admin/tables", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setTables(data.tables ?? []);
    }
  };

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableNumber,
          name: tableName || undefined,
          capacity: Number(capacity || 4),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menambah meja.");
      setTableNumber("");
      setTableName("");
      setCapacity("4");
      await refreshTables();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menambah meja.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (table: TableOverviewDTO) => {
    await fetch(`/api/admin/tables/${encodeURIComponent(table.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !table.isActive }),
    });
    await refreshTables();
  };

  const handleRegenerateToken = async (table: TableOverviewDTO) => {
    await fetch(`/api/admin/tables/${encodeURIComponent(table.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ regenerateToken: true }),
    });
    await refreshTables();
  };

  const handleDeleteTable = async (table: TableOverviewDTO) => {
    setErrorMsg(null);
    const res = await fetch(
      `/api/admin/tables/${encodeURIComponent(table.id)}`,
      { method: "DELETE" }
    );
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Gagal menghapus meja.");
      return;
    }
    await refreshTables();
  };

  const handleDownloadQrPng = (table: TableOverviewDTO) => {
    const canvas = document.getElementById(
      `qr-canvas-${table.id}`
    ) as HTMLCanvasElement | null;
    if (!canvas) return;
    const pngUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = pngUrl;
    link.download = `QR-BPK-Gundaling-Meja-${table.tableNumber}.png`;
    link.click();
  };

  const handlePrintCards = (singleId: string | null) => {
    setPrintSingleId(singleId);
    document.body.classList.add("printing-qr");
    setTimeout(() => {
      window.print();
      document.body.classList.remove("printing-qr");
      setPrintSingleId(null);
    }, 120);
  };

  const printableTables = printSingleId
    ? tables.filter((t) => t.id === printSingleId)
    : tables;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-stone-900">
            Manajemen Meja &amp; QR Code Generator
          </h2>
          <p className="text-sm text-stone-500">
            Setiap meja mendapatkan <code className="font-mono">tableToken</code>{" "}
            unik untuk URL QR <code className="font-mono">/meja/[tableToken]</code>.
          </p>
        </div>

        <Button onClick={() => handlePrintCards(null)}>
          <Printer className="h-4 w-4" />
          Cetak Semua Kartu QR
        </Button>
      </div>

      {/* Form Tambah Meja */}
      <form
        onSubmit={handleAddTable}
        className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
          <QrCode className="h-4 w-4 text-amber-600" />
          Tambah Meja Baru (Auto-Generate tableToken)
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-bold text-stone-500 mb-1">
              Nomor Meja *
            </label>
            <Input
              required
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              placeholder="Contoh: 13 atau VIP1"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-500 mb-1">
              Label Nama Meja
            </label>
            <Input
              value={tableName}
              onChange={(e) => setTableName(e.target.value)}
              placeholder="Otomatis: Meja [Nomor]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-500 mb-1">
              Kapasitas Kursi
            </label>
            <Input
              type="number"
              min={1}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
            />
          </div>
          <div className="flex items-end">
            <Button type="submit" disabled={isSubmitting} className="w-full">
              <Plus className="h-4 w-4" />
              {isSubmitting ? "Menyimpan..." : "Tambah Meja"}
            </Button>
          </div>
        </div>

        {errorMsg && (
          <p className="text-xs font-semibold text-red-600">{errorMsg}</p>
        )}
      </form>

      {/* Grid Daftar Meja + QR */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {tables.map((t) => {
          const qrUrl = `${baseUrl}/meja/${t.tableToken}`;
          return (
            <div
              key={t.id}
              className={`rounded-2xl border bg-white p-4 flex flex-col items-center text-center shadow-2xs ${
                t.isActive ? "border-stone-200" : "border-stone-200 opacity-65"
              }`}
            >
              <div className="w-full flex items-center justify-between mb-2">
                <Badge variant={t.isActive ? "success" : "secondary"}>
                  {t.isActive ? "Aktif" : "Nonaktif"}
                </Badge>
                <span className="text-xs font-medium text-stone-500">
                  {t.capacity} Kursi
                </span>
              </div>

              <h3 className="text-lg font-black text-stone-900">{t.name}</h3>
              <p className="text-[11px] font-mono text-stone-500 mb-3 truncate max-w-full">
                Token: {t.tableToken}
              </p>

              <div className="rounded-xl border border-stone-200 bg-white p-2.5">
                <QRCodeSVG value={qrUrl} size={136} />
                {/* Hidden High-Res Canvas untuk Download PNG */}
                <div className="hidden">
                  <QRCodeCanvas
                    id={`qr-canvas-${t.id}`}
                    value={qrUrl}
                    size={512}
                    includeMargin
                  />
                </div>
              </div>

              <Link
                href={`/meja/${t.tableToken}`}
                target="_blank"
                className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:underline"
              >
                Tes Link QR Meja <ExternalLink className="h-3 w-3" />
              </Link>

              <div className="mt-4 w-full grid grid-cols-2 gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleDownloadQrPng(t)}
                >
                  <Download className="h-3.5 w-3.5" />
                  PNG
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handlePrintCards(t.id)}
                >
                  <Printer className="h-3.5 w-3.5" />
                  Cetak
                </Button>
              </div>

              <div className="mt-2 w-full flex items-center justify-between gap-1 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => handleToggleActive(t)}
                  className="text-[11px] font-bold text-stone-600 hover:text-stone-900 cursor-pointer"
                >
                  {t.isActive ? "Nonaktifkan" : "Aktifkan"}
                </button>
                <button
                  type="button"
                  onClick={() => handleRegenerateToken(t)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:text-amber-800 cursor-pointer"
                  title="Buat ulang token QR baru"
                >
                  <RefreshCw className="h-3 w-3" />
                  Reset Token
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteTable(t)}
                  className="text-stone-400 hover:text-red-600 cursor-pointer"
                  title="Hapus meja"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Area Khusus Cetak Kartu QR (@media print) */}
      <div id="qr-print-area" className="hidden">
        {printableTables.map((t) => {
          const qrUrl = `${baseUrl}/meja/${t.tableToken}`;
          return (
            <div
              key={t.id}
              className="qr-card-item rounded-2xl border-2 border-stone-900 p-6 flex flex-col items-center text-center bg-white"
            >
              <p className="text-xs font-extrabold uppercase tracking-widest text-amber-700">
                BPK Gundaling Medan
              </p>
              <h2 className="mt-1 text-2xl font-black text-stone-950">
                {t.name}
              </h2>
              <p className="text-xs text-stone-600 mb-4">
                Scan QR untuk lihat menu &amp; pesan langsung dari HP Anda
              </p>
              <div className="p-3 border border-stone-300 rounded-xl bg-white">
                <QRCodeSVG value={qrUrl} size={180} />
              </div>
              <p className="mt-3 text-[10px] font-mono text-stone-500">
                {qrUrl}
              </p>
              <p className="mt-2 text-xs font-bold text-stone-900">
                DINE-IN ONLY • BAYAR DI KASIR
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
