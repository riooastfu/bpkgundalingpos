import { Suspense } from "react";
import { connection } from "next/server";
import { AdminReportsClient } from "@/components/admin/AdminReportsClient";
import { getAdminReports } from "@/lib/pos-service";

async function AdminReportsLoader() {
  await connection();
  const reports = await getAdminReports();
  return <AdminReportsClient initialReports={reports} />;
}

export default function AdminReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-stone-500">
          Memuat laporan keuangan &amp; analytics...
        </div>
      }
    >
      <AdminReportsLoader />
    </Suspense>
  );
}
