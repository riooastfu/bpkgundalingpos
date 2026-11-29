import { NextRequest, NextResponse } from "next/server";
import { createAdminProduct } from "@/lib/pos-service";
import { broadcastPosEvent } from "@/lib/realtime";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const product = await createAdminProduct({
      categoryId: body.categoryId,
      name: body.name,
      description: body.description,
      price: Number(body.price ?? 0),
      imageUrl: body.imageUrl ?? null,
      notePresets: Array.isArray(body.notePresets) ? body.notePresets : [],
      isAvailable: body.isAvailable ?? true,
    });

    await broadcastPosEvent({ type: "MENU_UPDATED" });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menambah menu.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
