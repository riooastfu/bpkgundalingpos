import { NextRequest, NextResponse } from "next/server";
import { createTableOrder } from "@/lib/pos-service";
import { broadcastPosEvent } from "@/lib/realtime";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tableNumber, sessionToken, items, orderNotes } = body as {
      tableNumber?: string;
      sessionToken?: string;
      items?: Array<{ productId: string; quantity: number; notes?: string }>;
      orderNotes?: string;
    };

    const targetToken = sessionToken || tableNumber;
    if (!targetToken || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Data sesi meja dan item pesanan wajib diisi." },
        { status: 400 }
      );
    }

    const result = await createTableOrder({
      tableNumberOrToken: targetToken,
      source: "QR_CUSTOMER",
      orderNotes,
      items,
    });

    await broadcastPosEvent({
      type: "ORDER_CREATED",
      tableNumber: result.tableNumber,
      tableId: result.order.tableId,
      orderNumber: result.order.orderNumber,
      source: "QR_CUSTOMER",
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal membuat pesanan.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
