import { NextRequest, NextResponse } from "next/server";
import { getWasteLogs, recordIngredientWaste } from "@/lib/inventory-service";

export async function GET() {
  try {
    const data = await getWasteLogs(100);
    return NextResponse.json(data);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal memuat riwayat bahan terbuang.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const ingredient = await recordIngredientWaste({
      ingredientId: String(body.ingredientId ?? ""),
      quantity: Number(body.quantity ?? 0),
      reason: String(body.reason ?? "Lainnya"),
      notes: body.notes ? String(body.notes) : undefined,
    });
    return NextResponse.json({ ingredient }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal mencatat bahan terbuang.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
