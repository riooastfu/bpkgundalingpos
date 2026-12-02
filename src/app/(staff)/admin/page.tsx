import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  QrCode,
  Receipt,
  UtensilsCrossed,
} from "lucide-react";
import { getLowStockAlerts } from "@/lib/inventory-service";
import {
  getActiveShift,
  getAdminReports,
  getCashierTablesOverview,
  getMenuCatalog,
} from "@/lib/pos-service";
import { formatRupiah } from "@/lib/utils";

async function AdminOverviewLoader() {
  await connection();
  const [tables, { products, categories }, reports, activeShift, lowStock] =
    await Promise.all([
      getCashierTablesOverview(),
      getMenuCatalog(),
      getAdminReports(),
      getActiveShift(),
      getLowStockAlerts(),
    ]);

  const occupiedTables = tables.filter((t) => t.activeSession !== null).length;
  const availableProducts = products.filter((p) => p.isAvailable).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-stone-900">
            Ringkasan Operasional Restoran
          </h2>
          <p className="text-sm text-stone-500">
            Pantau omzet, keterisian meja, ketersediaan menu, dan status shift
            kasir.
          </p>
        </div>
        <div
          className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold border ${
            activeShift
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-amber-50 border-amber-200 text-amber-800"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          {activeShift
            ? `Shift Kasir Aktif: ${activeShift.cashierName}`
            : "Belum Ada Shift Kasir Terbuka"}
        </div>
      </div>

      {/* Low-Stock Alert Banner */}
      {lowStock.totalAlerts > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:p-5 shadow-2xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-xl bg-amber-500/20 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-stone-900">
                  Peringatan Stok Bahan Baku ({lowStock.totalAlerts} item)
                </h3>
                <p className="text-xs text-stone-600 mt-0.5">
                  {lowStock.outOfStockCount > 0 && (
                    <span className="font-bold text-red-700">
                      {lowStock.outOfStockCount} bahan habis
                    </span>
                  )}
                  {lowStock.outOfStockCount > 0 &&
                    lowStock.lowStockCount > 0 &&
                    " • "}
                  {lowStock.lowStockCount > 0 && (
                    <span className="font-bold text-amber-800">
                      {lowStock.lowStockCount} bahan menipis
                    </span>
                  )}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {lowStock.items.slice(0, 6).map((item) => (
                    <span
                      key={item.id}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold ${
                        item.status === "OUT"
                          ? "border-red-200 bg-red-100 text-red-800"
                          : "border-amber-200 bg-white text-amber-900"
                      }`}
                    >
                      {item.name}: {item.currentStock.toLocaleString("id-ID")}{" "}
                      {item.unit}
                    </span>
                  ))}
                  {lowStock.items.length > 6 && (
                    <span className="inline-flex items-center px-2 py-1 text-[11px] font-bold text-stone-600">
                      +{lowStock.items.length - 6} lainnya
                    </span>
                  )}
                </div>
              </div>
            </div>

            <Link
              href="/admin/inventory?filter=low"
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-stone-800 shrink-0"
            >
              Restok Sekarang
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Omzet Hari Ini
          </p>
          <p className="mt-2 text-2xl font-black text-stone-900">
            {formatRupiah(reports.todayRevenue)}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {reports.todayTransactions} transaksi lunas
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
            {reports.monthTransactions} transaksi bulan ini
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Okupansi Meja
          </p>
          <p className="mt-2 text-2xl font-black text-stone-900">
            {occupiedTables} / {tables.length}
          </p>
          <p className="mt-1 text-xs text-stone-500">Meja sedang Open Bill</p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Katalog Menu
          </p>
          <p className="mt-2 text-2xl font-black text-stone-900">
            {availableProducts} / {products.length}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Tersedia di {categories.length} kategori
          </p>
        </div>
      </div>

      {/* Quick Module Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/admin/tables"
          className="group rounded-2xl border border-stone-200 bg-white p-5 hover:border-amber-400 transition shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <QrCode className="h-7 w-7 text-amber-600" />
            <ArrowRight className="h-4 w-4 text-stone-400 group-hover:text-amber-600" />
          </div>
          <h3 className="mt-3 text-base font-extrabold text-stone-900">
            Manajemen Meja &amp; Cetak QR
          </h3>
          <p className="mt-1 text-xs text-stone-500">
            Tambah nomor meja, generate token unik otomatis, download PNG atau
            cetak kartu QR siap tempel.
          </p>
        </Link>

        <Link
          href="/admin/menu"
          className="group rounded-2xl border border-stone-200 bg-white p-5 hover:border-amber-400 transition shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <UtensilsCrossed className="h-7 w-7 text-emerald-600" />
            <ArrowRight className="h-4 w-4 text-stone-400 group-hover:text-emerald-600" />
          </div>
          <h3 className="mt-3 text-base font-extrabold text-stone-900">
            Manajemen Menu &amp; Kategori
          </h3>
          <p className="mt-1 text-xs text-stone-500">
            CRUD menu, upload foto makanan, dan toggle status Habis/Tersedia
            secara real-time ke HP pelanggan.
          </p>
        </Link>

        <Link
          href="/admin/reports"
          className="group rounded-2xl border border-stone-200 bg-white p-5 hover:border-amber-400 transition shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <BarChart3 className="h-7 w-7 text-sky-600" />
            <ArrowRight className="h-4 w-4 text-stone-400 group-hover:text-sky-600" />
          </div>
          <h3 className="mt-3 text-base font-extrabold text-stone-900">
            Laporan Keuangan &amp; Best Seller
          </h3>
          <p className="mt-1 text-xs text-stone-500">
            Rekap omzet harian/bulanan, riwayat transaksi per tanggal, menu
            terlaris, dan rekonsiliasi shift kasir.
          </p>
        </Link>
      </div>

      {/* Ringkasan Menu Terlaris */}
      {reports.bestSellers.length > 0 && (
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-amber-600" />
              <h3 className="text-sm font-extrabold text-stone-900">
                Menu Terlaris Terbaru
              </h3>
            </div>
            <Link
              href="/admin/reports"
              className="text-xs font-bold text-amber-700 hover:underline"
            >
              Lihat Laporan Lengkap &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {reports.bestSellers.slice(0, 3).map((item, idx) => (
              <div
                key={item.productId}
                className="rounded-xl bg-stone-50 border border-stone-200 px-4 py-3 flex items-center justify-between"
              >
                <div>
                  <p className="text-[11px] font-bold text-amber-700">
                    #{idx + 1} Terlaris
                  </p>
                  <p className="text-sm font-bold text-stone-900">
                    {item.productName}
                  </p>
                  <p className="text-xs text-stone-500">
                    {item.quantitySold} porsi terjual
                  </p>
                </div>
                <span className="text-sm font-extrabold text-stone-900">
                  {formatRupiah(item.totalRevenue)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-stone-500">
          Memuat ringkasan admin...
        </div>
      }
    >
      <AdminOverviewLoader />
    </Suspense>
  );
}
