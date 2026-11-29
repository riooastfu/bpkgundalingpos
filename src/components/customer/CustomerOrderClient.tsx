"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  ReceiptText,
  Search,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CartDrawer } from "@/components/customer/CartDrawer";
import { ProductNoteModal } from "@/components/customer/ProductNoteModal";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { POS_REALTIME_CHANNEL } from "@/lib/realtime";
import { formatRupiah, formatTimeWIB } from "@/lib/utils";
import { useCartStore } from "@/store/useCartStore";
import type {
  CategoryDTO,
  OrderStatus,
  ProductDTO,
  TableSessionDTO,
} from "@/types/pos";

interface CustomerOrderClientProps {
  table: {
    id: string;
    tableNumber: string;
    name: string;
    tableToken: string;
    capacity: number;
    isActive: boolean;
  };
  sessionToken: string;
  initialSessionStatus: "OPEN" | "EXPIRED" | "NOT_FOUND";
  initialCategories: CategoryDTO[];
  initialProducts: ProductDTO[];
  initialSession: TableSessionDTO | null;
}

const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; variant: "warning" | "default" | "success" | "destructive" }
> = {
  PENDING: { label: "Menunggu Dapur", variant: "warning" },
  PROCESSING: { label: "Sedang Dimasak", variant: "default" },
  SERVED: { label: "Sudah Disajikan", variant: "success" },
  CANCELLED: { label: "Dibatalkan", variant: "destructive" },
};

export function CustomerOrderClient({
  table,
  sessionToken,
  initialSessionStatus,
  initialCategories,
  initialProducts,
  initialSession,
}: CustomerOrderClientProps) {
  const [activeTab, setActiveTab] = useState<"MENU" | "MY_ORDERS">("MENU");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [products, setProducts] = useState<ProductDTO[]>(initialProducts);
  const [session, setSession] = useState<TableSessionDTO | null>(initialSession);

  const [modalProduct, setModalProduct] = useState<ProductDTO | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sessionCompleted, setSessionCompleted] = useState(
    initialSessionStatus === "EXPIRED"
  );
  const hadActiveSessionRef = useRef(Boolean(initialSession));
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const {
    items: cartItems,
    setTableNumber,
    addItem,
    clearCart,
    getTotalItems,
    getTotalPrice,
  } = useCartStore();

  useEffect(() => {
    if (initialSessionStatus === "EXPIRED") {
      clearCart();
    } else {
      setTableNumber(sessionToken);
    }
  }, [sessionToken, initialSessionStatus, setTableNumber, clearCart]);

  const refreshTableAndMenu = useCallback(async () => {
    try {
      const [tableRes, menuRes] = await Promise.all([
        fetch(`/api/meja/${encodeURIComponent(sessionToken)}`, {
          cache: "no-store",
        }),
        fetch("/api/menu", { cache: "no-store" }),
      ]);

      if (tableRes.ok) {
        const tableJson = await tableRes.json();
        const nextSession = tableJson.activeSession ?? null;
        if (tableJson.sessionStatus === "EXPIRED") {
          hadActiveSessionRef.current = false;
          setSession(null);
          clearCart();
          setCartOpen(false);
          setModalProduct(null);
          setSessionCompleted(true);
        } else if (nextSession) {
          hadActiveSessionRef.current = true;
          setSession(nextSession);
        } else if (hadActiveSessionRef.current) {
          // Sesi meja baru saja dilunasi oleh kasir -> kunci layar & bersihkan keranjang
          hadActiveSessionRef.current = false;
          setSession(null);
          clearCart();
          setCartOpen(false);
          setModalProduct(null);
          setSessionCompleted(true);
        } else {
          setSession(null);
        }
      }
      if (menuRes.ok) {
        const menuJson = await menuRes.json();
        if (Array.isArray(menuJson.products)) {
          setProducts(menuJson.products);
        }
      }
    } catch {
      // Abaikan gangguan jaringan sementara
    }
  }, [sessionToken, clearCart]);

  // Realtime sync (Supabase Broadcast + fallback polling 5 detik)
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let channel: ReturnType<NonNullable<typeof supabase>["channel"]> | null =
      null;

    if (supabase) {
      channel = supabase
        .channel(POS_REALTIME_CHANNEL)
        .on("broadcast", { event: "pos-event" }, ({ payload }) => {
          if (
            (payload?.type === "SESSION_PAID" ||
              payload?.type === "PAYMENT_COMPLETED") &&
            payload?.tableNumber === table.tableNumber
          ) {
            hadActiveSessionRef.current = false;
            setSession(null);
            clearCart();
            setCartOpen(false);
            setModalProduct(null);
            setSessionCompleted(true);
            return;
          }
          refreshTableAndMenu();
        })
        .subscribe();
    }

    const interval = setInterval(refreshTableAndMenu, 5000);
    return () => {
      clearInterval(interval);
      if (supabase && channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [refreshTableAndMenu, table.tableNumber, clearCart]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCategory =
        selectedCategory === "ALL" || p.categoryId === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description ?? "").toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const handleConfirmAddItem = (
    product: ProductDTO,
    quantity: number,
    notes: string
  ) => {
    addItem(
      {
        productId: product.id,
        name: product.name,
        price: product.price,
        imageUrl: product.imageUrl,
        notes,
      },
      quantity
    );
    setFeedbackBanner({
      type: "success",
      text: `${quantity}x ${product.name} ditambahkan ke keranjang.`,
    });
    setTimeout(() => setFeedbackBanner(null), 2600);
  };

  const handleSubmitOrder = async (orderNotes: string) => {
    if (cartItems.length === 0) return;
    setIsSubmitting(true);
    setFeedbackBanner(null);

    try {
      const res = await fetch("/api/orders/customer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionToken,
          tableNumber: table.tableNumber,
          orderNotes,
          items: cartItems.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            notes: i.notes,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengirim pesanan.");
      }

      hadActiveSessionRef.current = Boolean(data.session);
      setSession(data.session);
      clearCart();
      setCartOpen(false);
      setActiveTab("MY_ORDERS");
      setFeedbackBanner({
        type: "success",
        text: `Pesanan ${data.order.orderNumber} berhasil dikirim ke dapur!`,
      });
    } catch (err) {
      setFeedbackBanner({
        type: "error",
        text:
          err instanceof Error ? err.message : "Terjadi kesalahan saat memesan.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalCartItems = getTotalItems();
  const totalCartPrice = getTotalPrice();
  const activeOrdersCount = session?.orders.filter(
    (o) => o.status !== "CANCELLED"
  ).length ?? 0;

  if (sessionCompleted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 p-6">
        <div className="max-w-sm w-full rounded-2xl bg-white p-7 text-center shadow-sm border border-stone-200 space-y-4">
          <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div className="space-y-1.5">
            <span className="inline-block rounded-full bg-emerald-50 border border-emerald-200 px-3 py-0.5 text-[11px] font-bold text-emerald-700">
              Sesi Ditutup / Kadaluarsa • Meja {table.tableNumber}
            </span>
            <h1 className="text-lg font-extrabold text-stone-900">
              Sesi Meja Telah Berakhir
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed">
              Sesi pemesanan untuk QR ini telah selesai atau ditutup oleh kasir{" "}
              <strong>BPK Gundaling Medan</strong>.
            </p>
          </div>
          <div className="rounded-xl bg-stone-50 border border-stone-200 p-3 text-xs text-stone-500">
            Untuk melakukan pemesanan baru, silakan scan QR Sesi terbaru yang
            diberikan oleh kasir atau pelayan kami.
          </div>
        </div>
      </div>
    );
  }

  if (!table.isActive) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-100 p-6">
        <div className="max-w-sm w-full rounded-2xl bg-white p-6 text-center shadow-sm border border-stone-200">
          <UtensilsCrossed className="h-10 w-10 text-stone-400 mx-auto mb-3" />
          <h1 className="text-lg font-bold text-stone-900">
            Meja {table.tableNumber} Sedang Nonaktif
          </h1>
          <p className="mt-2 text-sm text-stone-500">
            Silakan hubungi pelayan atau kasir BPK Gundaling Medan untuk bantuan.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 pb-28">
      {/* Sticky Header: Identitas Meja Otomatis (Locked from QR) */}
      <header className="sticky top-0 z-30 bg-stone-900 text-white shadow-md">
        <div className="mx-auto max-w-2xl px-4 py-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-stone-950">
                  <Flame className="h-3 w-3" />
                  Dine-In Only
                </span>
                <span className="text-xs text-stone-300 truncate">
                  Self-Order QR Menu
                </span>
              </div>
              <h1 className="mt-1 text-base sm:text-lg font-extrabold tracking-tight truncate">
                Meja No. {table.tableNumber} — BPK Gundaling Medan
              </h1>
            </div>

            {session && (
              <button
                type="button"
                onClick={() => setActiveTab("MY_ORDERS")}
                className="shrink-0 rounded-xl bg-white/10 border border-white/15 px-3 py-1.5 text-right hover:bg-white/15 transition cursor-pointer"
              >
                <p className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                  Open Bill Meja
                </p>
                <p className="text-sm font-extrabold text-white">
                  {formatRupiah(session.totalAmount)}
                </p>
              </button>
            )}
          </div>

          {/* Segmented Tab: Menu vs Pesanan Saya */}
          <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-stone-800 p-1">
            <button
              type="button"
              onClick={() => setActiveTab("MENU")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                activeTab === "MENU"
                  ? "bg-amber-500 text-stone-950 shadow-xs"
                  : "text-stone-300 hover:text-white"
              }`}
            >
              <UtensilsCrossed className="h-4 w-4" />
              Daftar Menu
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("MY_ORDERS")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                activeTab === "MY_ORDERS"
                  ? "bg-amber-500 text-stone-950 shadow-xs"
                  : "text-stone-300 hover:text-white"
              }`}
            >
              <ReceiptText className="h-4 w-4" />
              Pesanan Saya
              {activeOrdersCount > 0 && (
                <span className="rounded-full bg-stone-950/20 px-1.5 py-0.5 text-[11px] font-extrabold">
                  {activeOrdersCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-4">
        {feedbackBanner && (
          <div
            className={`mb-4 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-xs border ${
              feedbackBanner.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-red-50 text-red-800 border-red-200"
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedbackBanner.text}</span>
          </div>
        )}

        {activeTab === "MENU" ? (
          <div className="space-y-4">
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari BPK panggang, saksang, badak..."
                className="w-full rounded-xl border border-stone-200 bg-white pl-10 pr-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 shadow-2xs focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory("ALL")}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold border transition cursor-pointer ${
                  selectedCategory === "ALL"
                    ? "bg-stone-900 text-white border-stone-900"
                    : "bg-white text-stone-700 border-stone-200 hover:bg-stone-100"
                }`}
              >
                Semua Menu
              </button>
              {initialCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold border transition cursor-pointer ${
                    selectedCategory === cat.id
                      ? "bg-amber-600 text-white border-amber-600"
                      : "bg-white text-stone-700 border-stone-200 hover:bg-stone-100"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Product List */}
            <div className="grid grid-cols-1 gap-3">
              {filteredProducts.length === 0 ? (
                <div className="rounded-2xl bg-white border border-stone-200 p-8 text-center text-sm text-stone-500">
                  Menu tidak ditemukan untuk pencarian &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                filteredProducts.map((product) => {
                  const inCartCount = cartItems
                    .filter((i) => i.productId === product.id)
                    .reduce((sum, i) => sum + i.quantity, 0);

                  return (
                    <div
                      key={product.id}
                      className={`flex items-stretch justify-between gap-3 rounded-2xl border bg-white p-3.5 shadow-2xs transition ${
                        product.isAvailable
                          ? "border-stone-200 hover:border-amber-300"
                          : "border-stone-200 bg-stone-50/80 opacity-75"
                      }`}
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        {/* Food Visual Placeholder / Thumbnail */}
                        <div className="h-20 w-20 shrink-0 rounded-xl bg-gradient-to-br from-amber-100 to-orange-100 border border-amber-200/70 flex flex-col items-center justify-center text-amber-800 relative overflow-hidden">
                          {product.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <>
                              <ChefHat className="h-6 w-6 text-amber-700/80" />
                              <span className="mt-1 text-[9px] font-bold uppercase tracking-wider text-amber-900/70">
                                Gundaling
                              </span>
                            </>
                          )}
                          {!product.isAvailable && (
                            <div className="absolute inset-0 bg-stone-900/65 flex items-center justify-center">
                              <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
                                Habis
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="font-bold text-sm sm:text-base text-stone-900 leading-snug">
                              {product.name}
                            </h3>
                            {inCartCount > 0 && (
                              <Badge variant="default" className="text-[10px] px-2 py-0">
                                {inCartCount} di keranjang
                              </Badge>
                            )}
                          </div>
                          {product.description && (
                            <p className="mt-1 text-xs text-stone-500 line-clamp-2">
                              {product.description}
                            </p>
                          )}
                          <p className="mt-2 text-sm font-extrabold text-amber-700">
                            {formatRupiah(product.price)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col justify-end shrink-0">
                        {product.isAvailable ? (
                          <Button
                            size="sm"
                            onClick={() => setModalProduct(product)}
                            className="rounded-xl px-3.5"
                          >
                            + Pesan
                          </Button>
                        ) : (
                          <span className="rounded-lg bg-stone-200 px-2.5 py-1.5 text-xs font-bold text-stone-500">
                            Habis
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          /* TAB: PESANAN SAYA (OPEN BILL TRACKING) */
          <div className="space-y-4">
            {!session || session.orders.length === 0 ? (
              <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center">
                <Sparkles className="h-9 w-9 text-amber-500 mx-auto mb-2.5" />
                <h2 className="text-base font-bold text-stone-900">
                  Belum Ada Pesanan di Meja {table.tableNumber}
                </h2>
                <p className="mt-1 text-sm text-stone-500">
                  Pilih hidangan khas BPK Gundaling dari menu lalu klik{" "}
                  <strong>Pesan Sekarang</strong>.
                </p>
                <Button
                  className="mt-4"
                  onClick={() => setActiveTab("MENU")}
                >
                  Lihat Daftar Menu
                </Button>
              </div>
            ) : (
              <>
                {/* Open Bill Summary Card */}
                <div className="rounded-2xl bg-gradient-to-br from-stone-900 to-stone-800 p-5 text-white shadow-md">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                        Total Tagihan Sementara (Open Bill)
                      </p>
                      <p className="mt-1 text-2xl font-black">
                        {formatRupiah(session.totalAmount)}
                      </p>
                      <p className="mt-1 text-xs text-stone-300">
                        Kode Bill: {session.sessionCode} •{" "}
                        {activeOrdersCount} kali pengiriman pesanan
                      </p>
                    </div>
                    <Badge variant="warning" className="shrink-0">
                      Bayar di Kasir
                    </Badge>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                    <span className="text-xs text-stone-300">
                      Ingin nambah menu lagi?
                    </span>
                    <Button
                      size="sm"
                      onClick={() => setActiveTab("MENU")}
                      className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-extrabold"
                    >
                      + Tambah Pesanan
                    </Button>
                  </div>
                </div>

                {/* Order Batches (Repeat Orders) */}
                <div className="space-y-3">
                  {session.orders.map((order, idx) => {
                    const meta = ORDER_STATUS_META[order.status];
                    return (
                      <div
                        key={order.id}
                        className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs"
                      >
                        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
                          <div>
                            <p className="text-sm font-bold text-stone-900">
                              Pesanan #{session.orders.length - idx} •{" "}
                              <span className="font-mono text-xs text-stone-500">
                                {order.orderNumber}
                              </span>
                            </p>
                            <p className="flex items-center gap-1 text-xs text-stone-500 mt-0.5">
                              <Clock className="h-3 w-3" />
                              {formatTimeWIB(order.createdAt)} WIB
                            </p>
                          </div>
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </div>

                        <div className="mt-3 space-y-2">
                          {order.items
                            .filter((i) => i.status === "ACTIVE")
                            .map((item) => (
                              <div
                                key={item.id}
                                className="flex items-start justify-between gap-3 text-sm"
                              >
                                <div>
                                  <p className="font-semibold text-stone-800">
                                    {item.quantity}x {item.productName}
                                  </p>
                                  {item.notes && (
                                    <p className="text-xs text-amber-700">
                                      Catatan: {item.notes}
                                    </p>
                                  )}
                                </div>
                                <span className="font-semibold text-stone-700 shrink-0">
                                  {formatRupiah(item.subtotal)}
                                </span>
                              </div>
                            ))}
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-stone-100 flex justify-between text-xs font-bold text-stone-700">
                          <span>Subtotal Pesanan Ini</span>
                          <span>{formatRupiah(order.subtotal)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </main>

      {/* Sticky Bottom Cart Bar */}
      {totalCartItems > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-40 p-3 bg-gradient-to-t from-stone-100 via-stone-100/95 to-transparent">
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="w-full flex items-center justify-between rounded-2xl bg-amber-600 hover:bg-amber-700 text-white px-4 py-3.5 shadow-lg transition active:scale-[0.99] cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="relative rounded-xl bg-white/20 p-2">
                  <ShoppingBag className="h-5 w-5" />
                  <span className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full bg-stone-950 text-[11px] font-extrabold text-amber-400 flex items-center justify-center">
                    {totalCartItems}
                  </span>
                </div>
                <div className="text-left">
                  <p className="text-xs font-medium text-amber-100">
                    {totalCartItems} item di keranjang • Meja {table.tableNumber}
                  </p>
                  <p className="text-base font-extrabold">
                    {formatRupiah(totalCartPrice)}
                  </p>
                </div>
              </div>
              <span className="rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-amber-700 shadow-xs">
                Lihat &amp; Pesan
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      <ProductNoteModal
        product={modalProduct}
        open={Boolean(modalProduct)}
        onClose={() => setModalProduct(null)}
        onConfirm={handleConfirmAddItem}
      />

      <CartDrawer
        tableNumber={table.tableNumber}
        tableName={table.name}
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onSubmitOrder={handleSubmitOrder}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
