import { NextResponse } from "next/server";
import { getLowStockAlerts } from "@/lib/inventory-service";

export async function GET() {
  try {
    const alerts = await getLowStockAlerts();
    return NextResponse.json(alerts);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal memuat peringatan stok.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
