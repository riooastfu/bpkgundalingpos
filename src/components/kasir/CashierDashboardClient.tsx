"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  BellOff,
  Calculator,
  Flame,
  LayoutGrid,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Volume2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ThermalReceipt } from "@/components/shared/ThermalReceipt";
import { ManualOrderModal } from "@/components/kasir/ManualOrderModal";
import { PaymentModal } from "@/components/kasir/PaymentModal";
import { ShiftModal } from "@/components/kasir/ShiftModal";
import { TableBillPanel } from "@/components/kasir/TableBillPanel";
import { TableGrid } from "@/components/kasir/TableGrid";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { POS_REALTIME_CHANNEL, type PosRealtimePayload } from "@/lib/realtime";
import { formatRupiah, playOrderBell } from "@/lib/utils";
import { useCashierStore } from "@/store/useCashierStore";
import type {
  LowStockSummaryDTO,
  OrderDTO,
  OrderStatus,
  ProductDTO,
  ReceiptData,
  ShiftDTO,
  TableOverviewDTO,
} from "@/types/pos";

interface CashierDashboardClientProps {
  initialTables: TableOverviewDTO[];
  initialProducts: ProductDTO[];
  initialShift: ShiftDTO | null;
}

export function CashierDashboardClient({
  initialTables,
  initialProducts,
  initialShift,
}: CashierDashboardClientProps) {
  const router = useRouter();
  const [tables, setTables] = useState<TableOverviewDTO[]>(initialTables);
  const [isMutating, setIsMutating] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paidReceipt, setPaidReceipt] = useState<ReceiptData | null>(null);
  const [manualOrderOpen, setManualOrderOpen] = useState(false);
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [incomingAlert, setIncomingAlert] = useState<string | null>(null);
  const [lowStockAlerts, setLowStockAlerts] =
    useState<LowStockSummaryDTO | null>(null);
  const [lowStockModalOpen, setLowStockModalOpen] = useState(false);

  // Print state
  const [printState, setPrintState] = useState<{
    mode: "RECEIPT" | "KITCHEN" | "SESSION_QR";
    paperWidth: "58mm" | "80mm";
    receipt?: ReceiptData | null;
    kitchenOrder?: {
      tableNumber: string;
      tableName: string;
      order: OrderDTO;
    } | null;
    sessionQr?: {
      tableNumber: string;
      tableName: string;
      sessionCode: string;
      qrUrl: string;
    } | null;
  }>({
    mode: "RECEIPT",
    paperWidth: "80mm",
  });

  const {
    selectedTableId,
    setSelectedTableId,
    activeShift,
    setActiveShift,
    soundEnabled,
    toggleSound,
    statusFilter,
    setStatusFilter,
  } = useCashierStore();

  const previousPendingTotalRef = useRef<number>(
    initialTables.reduce((sum, t) => sum + t.pendingOrdersCount, 0)
  );

  useEffect(() => {
    setActiveShift(initialShift);
    fetch("/api/kasir/inventory/alerts", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LowStockSummaryDTO | null) => {
        if (data) setLowStockAlerts(data);
      })
      .catch(() => {});
    if (!selectedTableId && initialTables.length > 0) {
      const firstBusy =
        initialTables.find((t) => t.visualStatus === "NEW_ORDER") ??
        initialTables.find((t) => t.visualStatus === "OPEN_BILL") ??
        initialTables[0];
      setSelectedTableId(firstBusy.id);
    }
  }, [initialShift, initialTables, selectedTableId, setActiveShift, setSelectedTableId]);

  const refreshCashierData = useCallback(async () => {
    setIsSyncing(true);
    try {
      const [tablesRes, shiftRes, alertsRes] = await Promise.all([
        fetch("/api/kasir/tables", { cache: "no-store" }),
        fetch("/api/kasir/shifts", { cache: "no-store" }),
        fetch("/api/kasir/inventory/alerts", { cache: "no-store" }),
      ]);

      if (tablesRes.ok) {
        const data = await tablesRes.json();
        const nextTables: TableOverviewDTO[] = data.tables ?? [];
        const newPendingTotal = nextTables.reduce(
          (sum, t) => sum + t.pendingOrdersCount,
          0
        );

        if (newPendingTotal > previousPendingTotalRef.current && soundEnabled) {
          playOrderBell();
          setIncomingAlert("Pesanan baru masuk dari QR Meja!");
          setTimeout(() => setIncomingAlert(null), 5000);
        }
        previousPendingTotalRef.current = newPendingTotal;
        setTables(nextTables);
      }

      if (shiftRes.ok) {
        const shiftJson = await shiftRes.json();
        setActiveShift(shiftJson.shift ?? null);
      }

      if (alertsRes.ok) {
        const alertsJson: LowStockSummaryDTO = await alertsRes.json();
        setLowStockAlerts(alertsJson);
      }
    } finally {
      setIsSyncing(false);
    }
  }, [soundEnabled, setActiveShift]);

  // Supabase Realtime + fast 4-second polling fallback
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let channel: ReturnType<NonNullable<typeof supabase>["channel"]> | null =
      null;

    if (supabase) {
      channel = supabase
        .channel(POS_REALTIME_CHANNEL)
        .on("broadcast", { event: "pos-event" }, ({ payload }) => {
          const evt = payload as PosRealtimePayload | undefined;
          if (evt?.type === "ORDER_CREATED" && evt.source === "QR_CUSTOMER") {
            if (soundEnabled) playOrderBell();
            setIncomingAlert(
              `Pesanan baru dari Meja ${evt.tableNumber ?? ""} (${
                evt.orderNumber ?? ""
              })!`
            );
            setTimeout(() => setIncomingAlert(null), 5000);
          }
          refreshCashierData();
        })
        .subscribe();
    }

    const interval = setInterval(refreshCashierData, 4000);
    return () => {
      clearInterval(interval);
      if (supabase && channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [refreshCashierData, soundEnabled]);

  const selectedTable = useMemo(
    () => tables.find((t) => t.id === selectedTableId) ?? null,
    [tables, selectedTableId]
  );

  const filteredTables = useMemo(() => {
    if (statusFilter === "ALL") return tables;
    return tables.filter((t) => t.visualStatus === statusFilter);
  }, [tables, statusFilter]);

  const counts = useMemo(() => {
    return {
      all: tables.length,
      newOrder: tables.filter((t) => t.visualStatus === "NEW_ORDER").length,
      openBill: tables.filter((t) => t.visualStatus === "OPEN_BILL").length,
      empty: tables.filter((t) => t.visualStatus === "EMPTY").length,
    };
  }, [tables]);

  const handleUpdateOrderStatus = async (
    orderId: string,
    status: OrderStatus
  ) => {
    setIsMutating(true);
    try {
      await fetch("/api/kasir/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, status }),
      });
      await refreshCashierData();
    } finally {
      setIsMutating(false);
    }
  };

  const handleUpdateItemQty = async (itemId: string, newQty: number) => {
    setIsMutating(true);
    try {
      await fetch(`/api/kasir/orders/items/${encodeURIComponent(itemId)}`, {
        method: newQty <= 0 ? "DELETE" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: newQty <= 0 ? undefined : JSON.stringify({ quantity: newQty }),
      });
      await refreshCashierData();
    } finally {
      setIsMutating(false);
    }
  };

  const handleOpenSession = async (tableId: string) => {
    setIsMutating(true);
    try {
      const res = await fetch("/api/kasir/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId }),
      });
      if (res.ok) {
        await refreshCashierData();
      }
    } finally {
      setIsMutating(false);
    }
  };

  const handleCloseSession = async (sessionId: string) => {
    setIsMutating(true);
    try {
      const res = await fetch(
        `/api/kasir/sessions?sessionId=${encodeURIComponent(sessionId)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        await refreshCashierData();
      }
    } finally {
      setIsMutating(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const triggerPrint = (nextPrint: typeof printState) => {
    setPrintState(nextPrint);
    setTimeout(() => {
      window.print();
    }, 120);
  };

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col">
      {/* Top Bar Kasir */}
      <header className="bg-stone-900 text-white border-b border-stone-800 px-4 lg:px-6 py-3">
        <div className="mx-auto max-w-[1440px] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-500 text-stone-950 flex items-center justify-center font-black">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight">
                POS Kasir — BPK Gundaling Medan
              </h1>
              <p className="text-xs text-stone-400">
                Monitor Pesanan QR Real-Time &amp; Manajemen Open Bill Meja
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            {/* Low-Stock Alert Indicator */}
            {lowStockAlerts && lowStockAlerts.totalAlerts > 0 && (
              <button
                type="button"
                onClick={() => setLowStockModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/60 bg-amber-500/20 px-3 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
              >
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                Stok Menipis ({lowStockAlerts.totalAlerts})
              </button>
            )}

            {/* Shift Indicator */}
            <button
              type="button"
              onClick={() => setShiftModalOpen(true)}
              className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold border transition cursor-pointer ${
                activeShift
                  ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/60"
                  : "bg-red-950/60 border-red-500/40 text-red-300 hover:bg-red-900/60"
              }`}
            >
              <Calculator className="h-4 w-4" />
              {activeShift
                ? `Shift Aktif (${activeShift.cashierName}) • Modal ${formatRupiah(
                    activeShift.openAmount
                  )}`
                : "Shift Belum Dibuka"}
            </button>

            <button
              type="button"
              onClick={toggleSound}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-bold text-stone-200 hover:bg-stone-700 cursor-pointer"
              title="Aktif/Nonaktifkan Bel Pesanan"
            >
              {soundEnabled ? (
                <>
                  <Bell className="h-4 w-4 text-amber-400" />
                  Suara Aktif
                </>
              ) : (
                <>
                  <BellOff className="h-4 w-4 text-stone-400" />
                  Mute
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => playOrderBell()}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-bold text-stone-200 hover:bg-stone-700 cursor-pointer"
              title="Tes Suara Bel"
            >
              <Volume2 className="h-4 w-4" />
              Tes Bel
            </button>

            <button
              type="button"
              onClick={refreshCashierData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-bold text-stone-200 hover:bg-stone-700 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`}
              />
              Sync
            </button>

            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin &amp; QR
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-950/60 px-3 py-2 text-xs font-bold text-red-200 hover:bg-red-900/70 cursor-pointer"
              title="Keluar dari akun kasir"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      {/* Incoming Order Alert Banner */}
      {incomingAlert && (
        <div className="bg-red-600 text-white px-4 py-2.5 text-center text-sm font-extrabold animate-pulse">
          🔔 {incomingAlert}
        </div>
      )}

      {/* Main Split Workspace */}
      <main className="flex-1 mx-auto w-full max-w-[1440px] p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Kiri: Table Map & Status Filter */}
        <section className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-stone-200 p-3 shadow-2xs">
            <div className="flex items-center gap-2 text-sm font-bold text-stone-800 px-1">
              <LayoutGrid className="h-4 w-4 text-amber-600" />
              <span>Peta Meja Dine-In</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "ALL" as const, label: `Semua (${counts.all})` },
                {
                  id: "NEW_ORDER" as const,
                  label: `Pesanan Baru (${counts.newOrder})`,
                },
                {
                  id: "OPEN_BILL" as const,
                  label: `Open Bill (${counts.openBill})`,
                },
                { id: "EMPTY" as const, label: `Kosong (${counts.empty})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    statusFilter === tab.id
                      ? "bg-stone-900 text-white"
                      : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <TableGrid
            tables={filteredTables}
            selectedTableId={selectedTableId}
            onSelectTable={setSelectedTableId}
          />

          <div className="rounded-xl bg-white border border-stone-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
            <span>
              Tip Demo: Buka{" "}
              <Link
                href="/meja/05"
                target="_blank"
                className="font-bold text-amber-700 underline"
              >
                /meja/05
              </Link>{" "}
              di tab/HP lain lalu kirim pesanan untuk melihat notifikasi real-time di
              layar ini.
            </span>
            <Badge variant="outline">Auto-Sync Aktif</Badge>
          </div>
        </section>

        {/* Kanan: Detail Open Bill Meja Terpilih */}
        <section className="lg:col-span-5 xl:col-span-4 min-h-[540px]">
          <TableBillPanel
            table={selectedTable}
            onOpenManualOrder={() => setManualOrderOpen(true)}
            onOpenPayment={() => {
              setPaidReceipt(null);
              setPaymentModalOpen(true);
            }}
            onOpenSession={async () => {
              if (!selectedTable) return;
              await handleOpenSession(selectedTable.id);
            }}
            onCloseSession={handleCloseSession}
            onPrintSessionQr={(paperWidth) => {
              if (!selectedTable?.activeSession?.sessionToken) return;
              const qrUrl = `${window.location.origin}/meja/${selectedTable.activeSession.sessionToken}`;
              triggerPrint({
                mode: "SESSION_QR",
                paperWidth,
                sessionQr: {
                  tableNumber: selectedTable.tableNumber,
                  tableName: selectedTable.name,
                  sessionCode: selectedTable.activeSession.sessionCode,
                  qrUrl,
                },
              });
            }}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onUpdateItemQty={handleUpdateItemQty}
            onPrintKitchenTicket={(order) => {
              if (!selectedTable) return;
              triggerPrint({
                mode: "KITCHEN",
                paperWidth: "80mm",
                kitchenOrder: {
                  tableNumber: selectedTable.tableNumber,
                  tableName: selectedTable.name,
                  order,
                },
              });
            }}
            isMutating={isMutating}
          />
        </section>
      </main>

      {/* Modals */}
      <PaymentModal
        table={selectedTable}
        open={paymentModalOpen}
        completedReceipt={paidReceipt}
        onClose={() => {
          setPaidReceipt(null);
          setPaymentModalOpen(false);
        }}
        onSuccessPayment={(receipt) => {
          setPaidReceipt(receipt);
          refreshCashierData();
        }}
        onTriggerPrintReceipt={(receipt, paperWidth) => {
          triggerPrint({
            mode: "RECEIPT",
            paperWidth,
            receipt,
          });
        }}
      />

      <ManualOrderModal
        table={selectedTable}
        products={initialProducts}
        open={manualOrderOpen}
        onClose={() => setManualOrderOpen(false)}
        onOrderCreated={refreshCashierData}
      />

      <ShiftModal
        shift={activeShift}
        open={shiftModalOpen}
        onClose={() => setShiftModalOpen(false)}
        onShiftUpdated={(nextShift) => {
          setActiveShift(nextShift);
          refreshCashierData();
        }}
      />

      {/* Modal Peringatan Stok Menipis */}
      <Dialog open={lowStockModalOpen} onOpenChange={setLowStockModalOpen}>
        <DialogHeader onClose={() => setLowStockModalOpen(false)}>
          Peringatan Stok Bahan Baku
        </DialogHeader>
        <DialogBody className="space-y-2.5 max-h-80 overflow-y-auto">
          {lowStockAlerts?.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-xl border border-stone-200 px-3 py-2.5 text-xs"
            >
              <div>
                <p className="font-bold text-stone-900">{item.name}</p>
                <p className="text-stone-500">
                  Batas minimum: {item.minStock.toLocaleString("id-ID")}{" "}
                  {item.unit}
                </p>
              </div>
              <div className="text-right">
                <Badge
                  variant={item.status === "OUT" ? "destructive" : "warning"}
                >
                  {item.status === "OUT" ? "Habis" : "Menipis"}
                </Badge>
                <p className="font-extrabold text-stone-900 mt-1">
                  {item.currentStock.toLocaleString("id-ID")} {item.unit}
                </p>
              </div>
            </div>
          ))}
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setLowStockModalOpen(false)}
          >
            Tutup
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Hidden Thermal Print Container (58mm / 80mm) */}
      <ThermalReceipt
        mode={printState.mode}
        paperWidth={printState.paperWidth}
        receipt={printState.receipt}
        kitchenOrder={printState.kitchenOrder}
        sessionQr={printState.sessionQr}
      />
    </div>
  );
}
