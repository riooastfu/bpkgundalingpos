import { Suspense } from "react";
import { connection } from "next/server";
import { AdminTablesClient } from "@/components/admin/AdminTablesClient";
import { getCashierTablesOverview } from "@/lib/pos-service";

async function AdminTablesLoader() {
  await connection();
  const tables = await getCashierTablesOverview();
  return <AdminTablesClient initialTables={tables} />;
}

export default function AdminTablesPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-stone-500">
          Memuat daftar meja &amp; QR Code...
        </div>
      }
    >
      <AdminTablesLoader />
    </Suspense>
  );
}
