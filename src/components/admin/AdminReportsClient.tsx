"use client";

import React, { useState } from "react";
import { Award, Calendar, Eye, Filter, ReceiptText, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatDateTimeWIB, formatRupiah } from "@/lib/utils";
import type { AdminReportsDTO, TransactionHistoryDTO } from "@/types/pos";

export function AdminReportsClient({
  initialReports,
}: {
  initialReports: AdminReportsDTO;
}) {
  const [reports, setReports] = useState<AdminReportsDTO>(initialReports);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [method, setMethod] = useState("ALL");
  const [isFiltering, setIsFiltering] = useState(false);
  const [detailTx, setDetailTx] = useState<TransactionHistoryDTO | null>(null);

  const applyFilter = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsFiltering(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      if (method !== "ALL") params.set("method", method);

      const res = await fetch(`/api/admin/reports?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        setReports(await res.json());
      }
    } finally {
      setIsFiltering(false);
    }
  };

  const resetFilter = async () => {
    setStartDate("");
    setEndDate("");
    setMethod("ALL");
    const res = await fetch("/api/admin/reports", { cache: "no-store" });
    if (res.ok) {
      setReports(await res.json());
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-black text-stone-900">
          Laporan Keuangan, Menu Terlaris &amp; Rekap Shift
        </h2>
        <p className="text-sm text-stone-500">
          Pantau omzet harian/bulanan, riwayat pembayaran, dan selisih kas laci
          kasir.
        </p>
      </div>

      {/* Ringkasan Omzet */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Omzet Hari Ini
          </p>
          <p className="mt-2 text-2xl font-black text-stone-900">
            {formatRupiah(reports.todayRevenue)}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {reports.todayTransactions} bill lunas hari ini
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Omzet Bulan Ini
          </p>
          <p className="mt-2 text-2xl font-black text-amber-700">
            {formatRupiah(reports.monthRevenue)}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {reports.monthTransactions} transaksi bulan berjalan
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Rata-Rata Nilai Bill
          </p>
          <p className="mt-2 text-2xl font-black text-emerald-700">
            {formatRupiah(reports.averageOrderValue)}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Berdasarkan {reports.transactions.length} transaksi terfilter
          </p>
        </div>
      </div>

      {/* Filter Tanggal & Metode */}
      <form
        onSubmit={applyFilter}
        className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs flex flex-wrap items-end gap-3"
      >
        <div>
          <label className="flex items-center gap-1 text-xs font-bold text-stone-500 mb-1">
            <Calendar className="h-3.5 w-3.5" />
            Dari Tanggal
          </label>
          <Input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-40"
          />
        </div>
        <div>
          <label className="flex items-center gap-1 text-xs font-bold text-stone-500 mb-1">
            <Calendar className="h-3.5 w-3.5" />
            Sampai Tanggal
          </label>
          <Input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-40"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-stone-500 mb-1">
            Metode Pembayaran
          </label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="h-10 rounded-lg border border-stone-200 bg-white px-3 text-sm text-stone-900"
          >
            <option value="ALL">Semua Metode</option>
            <option value="CASH">Tunai (CASH)</option>
            <option value="QRIS">QRIS</option>
            <option value="DEBIT_EDC">Debit EDC</option>
            <option value="TRANSFER">Transfer Bank</option>
          </select>
        </div>
        <Button type="submit" disabled={isFiltering}>
          <Filter className="h-4 w-4" />
          {isFiltering ? "Memfilter..." : "Terapkan Filter"}
        </Button>
        <Button type="button" variant="outline" onClick={resetFilter}>
          Reset
        </Button>
      </form>

      {/* Grid: Riwayat Transaksi & Menu Terlaris */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Tabel Riwayat Transaksi */}
        <section className="lg:col-span-8 rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-stone-200 flex items-center gap-2">
            <ReceiptText className="h-4 w-4 text-amber-600" />
            <h3 className="text-sm font-extrabold text-stone-900">
              Riwayat Transaksi ({reports.transactions.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
                <tr>
                  <th className="px-4 py-3">Bill &amp; Waktu</th>
                  <th className="px-4 py-3">Meja</th>
                  <th className="px-4 py-3">Metode</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3 text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {reports.transactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-xs text-stone-500"
                    >
                      Belum ada transaksi pada rentang filter ini.
                    </td>
                  </tr>
                ) : (
                  reports.transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-stone-50/70">
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-bold text-stone-900">
                          {tx.sessionCode}
                        </p>
                        <p className="text-[11px] text-stone-500">
                          {formatDateTimeWIB(tx.paidAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-stone-800">
                        {tx.tableName}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline">{tx.method}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-extrabold text-stone-900">
                          {formatRupiah(tx.amountDue)}
                        </p>
                        {tx.method === "CASH" && (
                          <p className="text-[11px] text-stone-500 mt-0.5">
                            Bayar: {formatRupiah(tx.amountPaid)} • Kembali:{" "}
                            {formatRupiah(tx.changeAmount)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setDetailTx(tx)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Item
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Menu Terlaris (Best Seller) */}
        <section className="lg:col-span-4 rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-stone-200 flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-600" />
            <h3 className="text-sm font-extrabold text-stone-900">
              Menu Terlaris (Best Seller)
            </h3>
          </div>
          <div className="p-4 space-y-2.5">
            {reports.bestSellers.length === 0 ? (
              <p className="text-xs text-stone-500 text-center py-6">
                Belum ada data penjualan item.
              </p>
            ) : (
              reports.bestSellers.map((item, idx) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50/70 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-amber-700">
                      #{idx + 1} • {item.quantitySold} porsi
                    </p>
                    <p className="text-sm font-bold text-stone-900 truncate">
                      {item.productName}
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-stone-800 shrink-0">
                    {formatRupiah(item.totalRevenue)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Rekonsiliasi Shift Kasir (Cash Drawer) */}
      <section className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-2xs">
        <div className="px-5 py-4 border-b border-stone-200 flex items-center gap-2">
          <Wallet className="h-4 w-4 text-emerald-600" />
          <h3 className="text-sm font-extrabold text-stone-900">
            Riwayat &amp; Rekonsiliasi Shift Kasir
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
              <tr>
                <th className="px-4 py-3">Kasir &amp; Waktu</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Modal Awal</th>
                <th className="px-4 py-3">Tunai Masuk</th>
                <th className="px-4 py-3">Non-Tunai</th>
                <th className="px-4 py-3">Tutup Kas Aktual</th>
                <th className="px-4 py-3">Selisih</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {reports.shifts.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-stone-900">{s.cashierName}</p>
                    <p className="text-[11px] text-stone-500">
                      Buka: {formatDateTimeWIB(s.createdAt)}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={s.status === "OPEN" ? "warning" : "success"}
                    >
                      {s.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">{formatRupiah(s.openAmount)}</td>
                  <td className="px-4 py-3 text-emerald-700 font-semibold">
                    {formatRupiah(s.totalCashPayments)}
                  </td>
                  <td className="px-4 py-3 text-sky-700 font-semibold">
                    {formatRupiah(s.totalNonCashPayments)}
                  </td>
                  <td className="px-4 py-3 font-bold">
                    {s.closeAmount !== null
                      ? formatRupiah(s.closeAmount)
                      : "-"}
                  </td>
                  <td className="px-4 py-3 font-bold">
                    {s.cashVariance !== null ? (
                      <span
                        className={
                          s.cashVariance === 0
                            ? "text-emerald-700"
                            : "text-red-600"
                        }
                      >
                        {s.cashVariance >= 0 ? "+" : ""}
                        {formatRupiah(s.cashVariance)}
                      </span>
                    ) : (
                      "-"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Detail Item Transaksi */}
      <Dialog
        open={Boolean(detailTx)}
        onOpenChange={(isOpen) => !isOpen && setDetailTx(null)}
      >
        {detailTx && (
          <>
            <DialogHeader onClose={() => setDetailTx(null)}>
              Detail Transaksi {detailTx.sessionCode}
            </DialogHeader>
            <DialogBody className="space-y-3">
              <div className="rounded-xl bg-stone-50 border border-stone-200 p-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-stone-500">Meja</span>
                  <span className="font-bold">{detailTx.tableName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Kasir</span>
                  <span className="font-bold">{detailTx.cashierName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Metode Bayar</span>
                  <span className="font-bold">{detailTx.method}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Waktu Lunas</span>
                  <span>{formatDateTimeWIB(detailTx.paidAt)}</span>
                </div>
              </div>

              <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl">
                {detailTx.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="px-3.5 py-2.5 flex items-start justify-between gap-2 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-stone-900">
                        {item.quantity}x {item.name}
                      </p>
                      {item.notes && (
                        <p className="text-xs text-amber-700">
                          Catatan: {item.notes}
                        </p>
                      )}
                    </div>
                    <span className="font-bold text-stone-800">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 space-y-1.5 border-t border-stone-200">
                <div className="flex justify-between items-center text-sm font-bold text-stone-800">
                  <span>Total Tagihan</span>
                  <span>{formatRupiah(detailTx.amountDue)}</span>
                </div>
                <div className="flex justify-between items-center text-sm font-semibold text-stone-700">
                  <span>Uang Dibayar ({detailTx.method})</span>
                  <span>{formatRupiah(detailTx.amountPaid)}</span>
                </div>
                {detailTx.method === "CASH" && (
                  <div className="flex justify-between items-center text-sm font-extrabold text-emerald-700">
                    <span>Kembalian</span>
                    <span>{formatRupiah(detailTx.changeAmount)}</span>
                  </div>
                )}
              </div>
            </DialogBody>
            <DialogFooter>
              <Button onClick={() => setDetailTx(null)}>Tutup</Button>
            </DialogFooter>
          </>
        )}
      </Dialog>
    </div>
  );
}
