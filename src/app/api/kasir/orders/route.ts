import { NextRequest, NextResponse } from "next/server";
import { createTableOrder, updateOrderStatus } from "@/lib/pos-service";
import { broadcastPosEvent } from "@/lib/realtime";
import type { OrderStatus } from "@/types/pos";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tableNumber, items, orderNotes } = body as {
      tableNumber?: string;
      items?: Array<{ productId: string; quantity: number; notes?: string }>;
      orderNotes?: string;
    };

    if (!tableNumber || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Nomor meja dan item pesanan wajib diisi." },
        { status: 400 }
      );
    }

    const result = await createTableOrder({
      tableNumberOrToken: tableNumber,
      source: "CASHIER_MANUAL",
      orderNotes,
      items,
    });

    await broadcastPosEvent({
      type: "ORDER_CREATED",
      tableNumber: result.tableNumber,
      tableId: result.order.tableId,
      orderNumber: result.order.orderNumber,
      source: "CASHIER_MANUAL",
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal membuat pesanan manual.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId, status } = body as {
      orderId?: string;
      status?: OrderStatus;
    };

    if (!orderId || !status) {
      return NextResponse.json(
        { error: "orderId dan status wajib diisi." },
        { status: 400 }
      );
    }

    const updated = await updateOrderStatus(orderId, status);

    await broadcastPosEvent({
      type: "ORDER_UPDATED",
      orderNumber: updated.orderNumber,
      tableId: updated.tableId,
    });

    return NextResponse.json({ order: updated });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal mengubah status order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
