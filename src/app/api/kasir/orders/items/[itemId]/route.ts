import { NextRequest, NextResponse } from "next/server";
import { updateOrderItemQuantity } from "@/lib/pos-service";
import { broadcastPosEvent } from "@/lib/realtime";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ itemId: string }> }
) {
  try {
    const { itemId } = await context.params;
    const body = await req.json();
    const { quantity, notes } = body as { quantity: number; notes?: string };

    if (typeof quantity !== "number") {
      return NextResponse.json(
        { error: "Quantity harus berupa angka." },
        { status: 400 }
      );
    }

    const session = await updateOrderItemQuantity(itemId, quantity, notes);

    await broadcastPosEvent({
      type: "ORDER_UPDATED",
      tableId: session.tableId,
    });

    return NextResponse.json({ session });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memperbarui item.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ itemId: string }> }
) {
  try {
    const { itemId } = await context.params;
    const session = await updateOrderItemQuantity(itemId, 0);

    await broadcastPosEvent({
      type: "ORDER_UPDATED",
      tableId: session.tableId,
    });

    return NextResponse.json({ session });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menghapus item.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
