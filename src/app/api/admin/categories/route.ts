import { NextRequest, NextResponse } from "next/server";
import { createAdminCategory, deleteAdminCategory } from "@/lib/pos-service";
import { broadcastPosEvent } from "@/lib/realtime";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, sortOrder } = body as { name?: string; sortOrder?: number };
    if (!name) {
      return NextResponse.json(
        { error: "Nama kategori wajib diisi." },
        { status: 400 }
      );
    }
    const category = await createAdminCategory({ name, sortOrder });
    await broadcastPosEvent({ type: "MENU_UPDATED" });
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menambah kategori.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "ID kategori wajib disertakan." },
        { status: 400 }
      );
    }
    await deleteAdminCategory(id);
    await broadcastPosEvent({ type: "MENU_UPDATED" });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menghapus kategori.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
