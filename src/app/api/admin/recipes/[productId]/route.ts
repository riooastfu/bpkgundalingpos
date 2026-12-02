import { NextRequest, NextResponse } from "next/server";
import { upsertProductRecipe } from "@/lib/inventory-service";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ productId: string }> }
) {
  try {
    const { productId } = await context.params;
    const body = await req.json();
    const items = Array.isArray(body.items) ? body.items : [];

    await upsertProductRecipe(
      productId,
      items.map((item: { ingredientId?: string; quantity?: number }) => ({
        ingredientId: String(item.ingredientId ?? ""),
        quantity: Number(item.quantity ?? 0),
      }))
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menyimpan resep menu.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
