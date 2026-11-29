import { connection, NextRequest, NextResponse } from "next/server";
import { createAdminTable, getCashierTablesOverview } from "@/lib/pos-service";

export async function GET() {
  await connection();
  try {
    const tables = await getCashierTablesOverview();
    return NextResponse.json({ tables });
  } catch (error) {
    console.error("GET /api/admin/tables error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil daftar meja." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tableNumber, name, capacity } = body as {
      tableNumber?: string;
      name?: string;
      capacity?: number;
    };

    if (!tableNumber || !tableNumber.trim()) {
      return NextResponse.json(
        { error: "Nomor meja wajib diisi." },
        { status: 400 }
      );
    }

    const table = await createAdminTable({ tableNumber, name, capacity });
    return NextResponse.json({ table }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menambah meja.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
