import { connection, NextRequest, NextResponse } from "next/server";
import {
  closeCashierShift,
  getActiveShift,
  openCashierShift,
} from "@/lib/pos-service";
import { broadcastPosEvent } from "@/lib/realtime";

export async function GET() {
  await connection();
  try {
    const shift = await getActiveShift();
    return NextResponse.json({ shift });
  } catch (error) {
    console.error("GET /api/kasir/shifts error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil status shift." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { openAmount, openingCash, cashierName } = body as {
      openAmount?: number;
      openingCash?: number;
      cashierName?: string;
    };

    const shift = await openCashierShift(
      Number(openAmount ?? openingCash ?? 0),
      cashierName || "Kasir Utama"
    );

    await broadcastPosEvent({ type: "SHIFT_UPDATED" });
    return NextResponse.json({ shift }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal membuka shift.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { shiftId, closeAmount, actualClosingCash, notes } = body as {
      shiftId?: string;
      closeAmount?: number;
      actualClosingCash?: number;
      notes?: string;
    };

    if (!shiftId) {
      return NextResponse.json(
        { error: "shiftId wajib diisi." },
        { status: 400 }
      );
    }

    const shift = await closeCashierShift(
      shiftId,
      Number(closeAmount ?? actualClosingCash ?? 0),
      notes
    );

    await broadcastPosEvent({ type: "SHIFT_UPDATED" });
    return NextResponse.json({ shift });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menutup shift.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
