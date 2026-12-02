"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Flame,
  LayoutDashboard,
  LogOut,
  MonitorSmartphone,
  Package,
  QrCode,
  UtensilsCrossed,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/admin/tables", label: "Meja & QR", icon: QrCode },
  { href: "/admin/menu", label: "Menu & Kategori", icon: UtensilsCrossed },
  { href: "/admin/inventory", label: "Stok & Resep", icon: Package },
  { href: "/admin/reports", label: "Laporan & Shift", icon: BarChart3 },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [lowStockCount, setLowStockCount] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/inventory/alerts", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.totalAlerts === "number") {
          setLowStockCount(data.totalAlerts);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col">
      <header className="bg-stone-900 text-white border-b border-stone-800 sticky top-0 z-30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-amber-500 text-stone-950 flex items-center justify-center">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold leading-none">
                Admin BPK Gundaling Medan
              </h1>
              <p className="text-[11px] text-stone-400 mt-1">
                Panel Manajemen Pemilik
              </p>
            </div>
          </div>

          <nav className="flex items-center flex-wrap gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                    active
                      ? "bg-amber-500 text-stone-950"
                      : "text-stone-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                  {item.href === "/admin/inventory" && lowStockCount > 0 && (
                    <span className="ml-0.5 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-black leading-none text-white">
                      {lowStockCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/kasir"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-bold text-stone-200 hover:bg-stone-700"
            >
              <MonitorSmartphone className="h-4 w-4 text-emerald-400" />
              Buka POS Kasir
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-950/60 px-3 py-2 text-xs font-bold text-red-200 hover:bg-red-900/70 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl p-4 sm:p-6">
        {children}
      </main>
    </div>
  );
}
