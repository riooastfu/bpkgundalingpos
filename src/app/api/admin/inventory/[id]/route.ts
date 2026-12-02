import { NextRequest, NextResponse } from "next/server";
import {
  adjustIngredientStock,
  deleteIngredient,
  updateIngredient,
} from "@/lib/inventory-service";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    if (body.action === "adjust_stock") {
      const ingredient = await adjustIngredientStock(id, {
        type: body.type === "ADJUSTMENT" ? "ADJUSTMENT" : "IN",
        quantity: Number(body.quantity ?? 0),
        notes: body.notes,
      });
      return NextResponse.json({ ingredient });
    }

    const ingredient = await updateIngredient(id, {
      name: body.name,
      unit: body.unit,
      minStock: body.minStock !== undefined ? Number(body.minStock) : undefined,
      costPerUnit:
        body.costPerUnit !== undefined ? Number(body.costPerUnit) : undefined,
      isActive: body.isActive,
    });
    return NextResponse.json({ ingredient });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memperbarui bahan baku.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await deleteIngredient(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menghapus bahan baku.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
