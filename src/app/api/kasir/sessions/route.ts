import { NextRequest, NextResponse } from "next/server";
import { closeTableSession, openTableSession } from "@/lib/pos-service";
import { broadcastPosEvent } from "@/lib/realtime";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const tableIdOrNumber = String(
      body.tableId ?? body.tableNumber ?? ""
    ).trim();

    if (!tableIdOrNumber) {
      return NextResponse.json(
        { error: "tableId atau tableNumber wajib diisi." },
        { status: 400 }
      );
    }

    const result = await openTableSession(tableIdOrNumber);

    await broadcastPosEvent({
      type: "SESSION_OPENED",
      tableNumber: result.tableNumber,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal membuka sesi meja.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("sessionId")?.trim() ?? "";

    if (!sessionId) {
      return NextResponse.json(
        { error: "sessionId wajib diisi." },
        { status: 400 }
      );
    }

    const result = await closeTableSession(sessionId);

    await broadcastPosEvent({
      type: "SESSION_PAID",
      tableNumber: result.tableNumber,
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menutup sesi meja.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
