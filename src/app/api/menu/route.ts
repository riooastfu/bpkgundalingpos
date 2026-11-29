import { connection, NextResponse } from "next/server";
import { getMenuCatalog } from "@/lib/pos-service";

export async function GET() {
  await connection();
  try {
    const data = await getMenuCatalog();
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/menu error:", error);
    return NextResponse.json(
      { error: "Gagal memuat katalog menu." },
      { status: 500 }
    );
  }
}
