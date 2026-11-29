"use client";

import React from "react";
import { BellRing, CheckCircle2, Receipt, Users } from "lucide-react";
import { formatRupiah, formatTimeWIB } from "@/lib/utils";
import type { TableOverviewDTO } from "@/types/pos";

interface TableGridProps {
  tables: TableOverviewDTO[];
  selectedTableId: string | null;
  onSelectTable: (tableId: string) => void;
}

export function TableGrid({
  tables,
  selectedTableId,
  onSelectTable,
}: TableGridProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
      {tables.map((table) => {
        const isSelected = table.id === selectedTableId;
        const status = table.visualStatus;

        const cardStyle =
          status === "NEW_ORDER"
            ? "border-red-400 bg-red-50/70 ring-2 ring-red-400/30"
            : status === "OPEN_BILL"
              ? "border-amber-300 bg-amber-50/60"
              : status === "DISABLED"
                ? "border-stone-200 bg-stone-100 opacity-60"
                : "border-stone-200 bg-white hover:border-stone-300";

        return (
          <button
            key={table.id}
            type="button"
            onClick={() => onSelectTable(table.id)}
            className={`relative text-left rounded-2xl border p-4 transition-all cursor-pointer shadow-2xs ${cardStyle} ${
              isSelected
                ? "ring-2 ring-stone-900 border-stone-900 shadow-md"
                : ""
            }`}
          >
            {/* Pulsing Alert for New Order */}
            {status === "NEW_ORDER" && (
              <span className="absolute -top-2 -right-2 inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow-sm animate-pulse">
                <BellRing className="h-3 w-3" />
                {table.pendingOrdersCount} Baru
              </span>
            )}

            <div className="flex items-center justify-between gap-2">
              <span className="text-lg font-black text-stone-900">
                {table.name}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-500">
                <Users className="h-3.5 w-3.5" />
                {table.capacity}
              </span>
            </div>

            <div className="mt-2">
              {status === "EMPTY" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  <CheckCircle2 className="h-3 w-3" />
                  Kosong
                </span>
              )}
              {status === "OPEN_BILL" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[11px] font-bold text-amber-950">
                  <Receipt className="h-3 w-3" />
                  Open Bill
                </span>
              )}
              {status === "NEW_ORDER" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-800">
                  Ada Pesanan Baru
                </span>
              )}
              {status === "DISABLED" && (
                <span className="inline-flex rounded-full bg-stone-200 px-2.5 py-0.5 text-[11px] font-bold text-stone-600">
                  Nonaktif
                </span>
              )}
            </div>

            {table.activeSession ? (
              <div className="mt-3 pt-2.5 border-t border-black/10">
                <p className="text-[11px] text-stone-500">
                  Sejak {formatTimeWIB(table.activeSession.openedAt)} WIB
                </p>
                <p className="text-sm font-extrabold text-stone-900 mt-0.5">
                  {formatRupiah(table.activeSession.totalAmount)}
                </p>
              </div>
            ) : (
              <div className="mt-3 pt-2.5 border-t border-stone-100">
                <p className="text-xs text-stone-400">Siap menerima tamu</p>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
