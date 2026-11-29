import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CustomerOrderClient } from "@/components/customer/CustomerOrderClient";
import { getCustomerTableState, getMenuCatalog } from "@/lib/pos-service";

async function CustomerTableLoader({
  params,
}: {
  params: Promise<{ tableNumber: string }>;
}) {
  await connection();
  const { tableNumber } = await params;

  const [{ table, activeSession, sessionStatus }, { categories, products }] =
    await Promise.all([
      getCustomerTableState(tableNumber),
      getMenuCatalog(),
    ]);

  if (!table || sessionStatus === "NOT_FOUND") {
    notFound();
  }

  return (
    <CustomerOrderClient
      table={table}
      sessionToken={activeSession?.sessionToken ?? tableNumber}
      initialSessionStatus={sessionStatus}
      initialCategories={categories}
      initialProducts={products}
      initialSession={activeSession}
    />
  );
}

export default function MejaOrderPage({
  params,
}: {
  params: Promise<{ tableNumber: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6">
          <div className="text-center space-y-2">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-600 border-t-transparent mx-auto" />
            <p className="text-sm font-semibold text-stone-600">
              Memuat menu BPK Gundaling Medan...
            </p>
          </div>
        </div>
      }
    >
      <CustomerTableLoader params={params} />
    </Suspense>
  );
}
