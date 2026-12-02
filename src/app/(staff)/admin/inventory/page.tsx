import { Suspense } from "react";
import { connection } from "next/server";
import { AdminInventoryClient } from "@/components/admin/AdminInventoryClient";
import { getInventoryOverview } from "@/lib/inventory-service";

async function AdminInventoryLoader() {
  await connection();
  const data = await getInventoryOverview();
  return (
    <AdminInventoryClient
      initialIngredients={data.ingredients}
      initialProducts={data.productsWithRecipes}
      initialMovements={data.recentMovements}
      initialWasteLogs={data.wasteLogs}
      initialTotalWasteLoss={data.totalWasteLoss}
    />
  );
}

export default function AdminInventoryPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-stone-500">
          Memuat data stok bahan baku &amp; resep...
        </div>
      }
    >
      <AdminInventoryLoader />
    </Suspense>
  );
}
