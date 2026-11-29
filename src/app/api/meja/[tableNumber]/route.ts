import { NextRequest, NextResponse } from "next/server";
import { getCustomerTableState } from "@/lib/pos-service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ tableNumber: string }> }
) {
  try {
    const { tableNumber } = await context.params;
    const state = await getCustomerTableState(tableNumber);

    if (!state.table) {
      return NextResponse.json(
        { error: "Meja tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json(state);
  } catch (error) {
    console.error("GET /api/meja/[tableNumber] error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data meja." },
      { status: 500 }
    );
  }
}
