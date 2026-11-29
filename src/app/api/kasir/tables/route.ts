import { connection, NextResponse } from "next/server";
import { getCashierTablesOverview } from "@/lib/pos-service";

export async function GET() {
  await connection();
  try {
    const tables = await getCashierTablesOverview();
    return NextResponse.json({ tables });
  } catch (error) {
    console.error("GET /api/kasir/tables error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar meja kasir." },
      { status: 500 }
    );
  }
}
