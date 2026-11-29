import { NextRequest, NextResponse } from "next/server";
import { deleteAdminProduct, updateAdminProduct } from "@/lib/pos-service";
import { broadcastPosEvent } from "@/lib/realtime";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const product = await updateAdminProduct(id, body);
    await broadcastPosEvent({ type: "MENU_UPDATED" });
    return NextResponse.json({ product });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memperbarui menu.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await deleteAdminProduct(id);
    await broadcastPosEvent({ type: "MENU_UPDATED" });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menghapus menu.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
