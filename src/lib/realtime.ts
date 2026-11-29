import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type PosRealtimeEventType =
  | "ORDER_CREATED"
  | "ORDER_UPDATED"
  | "SESSION_OPENED"
  | "SESSION_PAID"
  | "MENU_UPDATED"
  | "SHIFT_UPDATED";

export interface PosRealtimePayload {
  type: PosRealtimeEventType;
  tableNumber?: string;
  tableId?: string;
  orderNumber?: string;
  source?: "QR_CUSTOMER" | "CASHIER_MANUAL";
  timestamp: string;
}

export const POS_REALTIME_CHANNEL = "bpk-gundaling-pos";

/**
 * Broadcast event ke Supabase Realtime (jika env tersedia).
 * Di sisi client, kasir & customer juga mendengarkan channel ini + fallback polling cepat.
 */
export async function broadcastPosEvent(payload: Omit<PosRealtimePayload, "timestamp">) {
  const fullPayload: PosRealtimePayload = {
    ...payload,
    timestamp: new Date().toISOString(),
  };

  try {
    const admin = createSupabaseAdminClient();
    if (!admin) return;

    const channel = admin.channel(POS_REALTIME_CHANNEL);
    await channel.send({
      type: "broadcast",
      event: "pos-event",
      payload: fullPayload,
    });
    await admin.removeChannel(channel);
  } catch (err) {
    console.warn("Supabase realtime broadcast skipped:", err);
  }
}
