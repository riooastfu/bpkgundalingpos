import { connection, NextRequest, NextResponse } from "next/server";
import { getAdminReports } from "@/lib/pos-service";

export async function GET(req: NextRequest) {
  await connection();
  try {
    const startDate = req.nextUrl.searchParams.get("startDate") || undefined;
    const endDate = req.nextUrl.searchParams.get("endDate") || undefined;
    const method = req.nextUrl.searchParams.get("method") || undefined;

    const reports = await getAdminReports({ startDate, endDate, method });
    return NextResponse.json(reports);
  } catch (error) {
    console.error("GET /api/admin/reports error:", error);
    return NextResponse.json(
      { error: "Gagal memuat laporan keuangan." },
      { status: 500 }
    );
  }
}
