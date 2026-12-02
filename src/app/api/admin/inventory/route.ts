import { NextRequest, NextResponse } from "next/server";
import { createIngredient, getInventoryOverview } from "@/lib/inventory-service";

export async function GET() {
  try {
    const overview = await getInventoryOverview();
    return NextResponse.json(overview);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memuat data stok.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const ingredient = await createIngredient({
      name: String(body.name ?? ""),
      unit: String(body.unit ?? ""),
      currentStock: Number(body.currentStock ?? 0),
      minStock: Number(body.minStock ?? 0),
      costPerUnit: Number(body.costPerUnit ?? 0),
    });
    return NextResponse.json({ ingredient }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menambah bahan baku.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
