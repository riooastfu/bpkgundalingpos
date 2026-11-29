import { NextRequest, NextResponse } from "next/server";
import { processSessionPayment } from "@/lib/pos-service";
import { broadcastPosEvent } from "@/lib/realtime";
import type { PaymentMethod } from "@/types/pos";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { sessionId, method, amountPaid, referenceNumber } = body as {
      sessionId?: string;
      method?: PaymentMethod;
      amountPaid?: number;
      referenceNumber?: string;
    };

    if (!sessionId || !method) {
      return NextResponse.json(
        { error: "sessionId dan metode pembayaran wajib diisi." },
        { status: 400 }
      );
    }

    const receipt = await processSessionPayment({
      sessionId,
      method,
      amountPaid: Number(amountPaid ?? 0),
      referenceNumber,
    });

    await broadcastPosEvent({
      type: "SESSION_PAID",
      tableNumber: receipt.tableNumber,
    });

    return NextResponse.json({ receipt });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memproses pembayaran.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
