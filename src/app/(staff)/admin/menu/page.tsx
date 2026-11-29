import { Suspense } from "react";
import { connection } from "next/server";
import { AdminMenuClient } from "@/components/admin/AdminMenuClient";
import { getMenuCatalog } from "@/lib/pos-service";

async function AdminMenuLoader() {
  await connection();
  const { categories, products } = await getMenuCatalog();
  return (
    <AdminMenuClient
      initialCategories={categories}
      initialProducts={products}
    />
  );
}

export default function AdminMenuPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-stone-500">
          Memuat manajemen menu &amp; kategori...
        </div>
      }
    >
      <AdminMenuLoader />
    </Suspense>
  );
}
