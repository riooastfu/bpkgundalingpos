import { NextRequest, NextResponse } from "next/server";
import { deleteAdminTable, updateAdminTable } from "@/lib/pos-service";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const table = await updateAdminTable(id, body);
    return NextResponse.json({ table });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memperbarui meja.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const res = await deleteAdminTable(id);
    return NextResponse.json(res);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menghapus meja.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
