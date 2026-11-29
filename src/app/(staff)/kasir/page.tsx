import { Suspense } from "react";
import { connection } from "next/server";
import { CashierDashboardClient } from "@/components/kasir/CashierDashboardClient";
import {
  getActiveShift,
  getCashierTablesOverview,
  getMenuCatalog,
} from "@/lib/pos-service";

async function CashierLoader() {
  await connection();
  const [tables, { products }, activeShift] = await Promise.all([
    getCashierTablesOverview(),
    getMenuCatalog(),
    getActiveShift(),
  ]);

  return (
    <CashierDashboardClient
      initialTables={tables}
      initialProducts={products}
      initialShift={activeShift}
    />
  );
}

export default function KasirPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-stone-100 flex items-center justify-center p-6">
          <div className="text-center space-y-2">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-600 border-t-transparent mx-auto" />
            <p className="text-sm font-semibold text-stone-600">
              Menyiapkan Dashboard POS Kasir...
            </p>
          </div>
        </div>
      }
    >
      <CashierLoader />
    </Suspense>
  );
}
