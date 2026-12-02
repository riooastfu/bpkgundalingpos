"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowDownUp,
  BookOpen,
  Edit3,
  FlameKindling,
  Package,
  Plus,
  PlusCircle,
  Search,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatDateTimeWIB, formatRupiah } from "@/lib/utils";
import type {
  IngredientDTO,
  ProductWithRecipeDTO,
  StockMovementDTO,
  WasteLogDTO,
} from "@/types/pos";

type ActiveTab = "ingredients" | "recipes" | "movements" | "waste";

const MOVEMENT_BADGE: Record<
  StockMovementDTO["type"],
  { label: string; variant: "success" | "warning" | "destructive" | "default" }
> = {
  IN: { label: "Restok", variant: "success" },
  OUT_ORDER: { label: "Terjual", variant: "warning" },
  ADJUSTMENT: { label: "Opname / Batal", variant: "default" },
  WASTE: { label: "Terbuang", variant: "destructive" },
};

export function AdminInventoryClient({
  initialIngredients,
  initialProducts,
  initialMovements,
  initialWasteLogs,
  initialTotalWasteLoss,
}: {
  initialIngredients: IngredientDTO[];
  initialProducts: ProductWithRecipeDTO[];
  initialMovements: StockMovementDTO[];
  initialWasteLogs: WasteLogDTO[];
  initialTotalWasteLoss: number;
}) {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<ActiveTab>("ingredients");
  const [showLowOnly, setShowLowOnly] = useState(
    () => searchParams.get("filter") === "low"
  );
  const [ingredients, setIngredients] =
    useState<IngredientDTO[]>(initialIngredients);
  const [products, setProducts] =
    useState<ProductWithRecipeDTO[]>(initialProducts);
  const [movements, setMovements] =
    useState<StockMovementDTO[]>(initialMovements);
  const [wasteLogs, setWasteLogs] = useState<WasteLogDTO[]>(initialWasteLogs);
  const [totalWasteLoss, setTotalWasteLoss] = useState<number>(
    initialTotalWasteLoss
  );
  const [search, setSearch] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modal Tambah/Edit Bahan Baku
  const [ingModalOpen, setIngModalOpen] = useState(false);
  const [editingIng, setEditingIng] = useState<IngredientDTO | null>(null);

  // Modal Restok / Opname
  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [stockTarget, setStockTarget] = useState<IngredientDTO | null>(null);
  const [stockMode, setStockMode] = useState<"IN" | "ADJUSTMENT">("IN");

  // Modal Catat Bahan Terbuang (Waste)
  const [wasteModalOpen, setWasteModalOpen] = useState(false);
  const [wasteTarget, setWasteTarget] = useState<IngredientDTO | null>(null);

  // Modal Atur Resep Menu
  const [recipeModalProduct, setRecipeModalProduct] =
    useState<ProductWithRecipeDTO | null>(null);

  const refreshData = async () => {
    const res = await fetch("/api/admin/inventory", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setIngredients(data.ingredients ?? []);
      setProducts(data.productsWithRecipes ?? []);
      setMovements(data.recentMovements ?? []);
      setWasteLogs(data.wasteLogs ?? []);
      setTotalWasteLoss(data.totalWasteLoss ?? 0);
    }
  };

  const handleDeleteIngredient = async (ing: IngredientDTO) => {
    setErrorMsg(null);
    const res = await fetch(
      `/api/admin/inventory/${encodeURIComponent(ing.id)}`,
      { method: "DELETE" }
    );
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Gagal menghapus bahan baku.");
      return;
    }
    await refreshData();
  };

  const alertIngredients = useMemo(
    () =>
      ingredients.filter(
        (i) =>
          i.isActive &&
          (i.currentStock <= 0 ||
            (i.minStock > 0 && i.currentStock <= i.minStock))
      ),
    [ingredients]
  );

  const filteredIngredients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ingredients.filter((i) => {
      if (showLowOnly) {
        const isAlert =
          i.isActive &&
          (i.currentStock <= 0 ||
            (i.minStock > 0 && i.currentStock <= i.minStock));
        if (!isAlert) return false;
      }
      if (!q) return true;
      return (
        i.name.toLowerCase().includes(q) || i.unit.toLowerCase().includes(q)
      );
    });
  }, [ingredients, search, showLowOnly]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
    );
  }, [products, search]);

  const filteredMovements = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return movements;
    return movements.filter(
      (m) =>
        m.ingredientName.toLowerCase().includes(q) ||
        (m.notes ?? "").toLowerCase().includes(q)
    );
  }, [movements, search]);

  const filteredWasteLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return wasteLogs;
    return wasteLogs.filter(
      (w) =>
        w.ingredientName.toLowerCase().includes(q) ||
        (w.notes ?? "").toLowerCase().includes(q)
    );
  }, [wasteLogs, search]);

  const productsWithRecipeCount = products.filter(
    (p) => p.recipeItems.length > 0
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-stone-900">
            Manajemen Stok &amp; Resep Menu
          </h2>
          <p className="text-sm text-stone-500">
            Atur takaran bahan baku per menu agar stok otomatis terpotong setiap
            pesanan masuk.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setWasteTarget(null);
              setWasteModalOpen(true);
            }}
            disabled={ingredients.length === 0}
          >
            <FlameKindling className="h-4 w-4 text-red-600" />
            Catat Waste
          </Button>
          <Button
            onClick={() => {
              setEditingIng(null);
              setIngModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Tambah Bahan Baku
          </Button>
        </div>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-semibold text-stone-500">
            Total Bahan Baku
          </p>
          <p className="text-2xl font-black text-stone-900 mt-1">
            {ingredients.length}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-semibold text-stone-500">
            Menu Memiliki Resep
          </p>
          <p className="text-2xl font-black text-amber-700 mt-1">
            {productsWithRecipeCount}{" "}
            <span className="text-sm font-semibold text-stone-400">
              / {products.length} menu
            </span>
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-semibold text-stone-500">
            Log Pergerakan Terbaru
          </p>
          <p className="text-2xl font-black text-stone-900 mt-1">
            {movements.length}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <p className="text-xs font-semibold text-stone-500">
            Estimasi Kerugian Waste
          </p>
          <p className="text-2xl font-black text-red-600 mt-1">
            {formatRupiah(totalWasteLoss)}
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      {alertIngredients.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-950">
            <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
            <span>
              <strong>{alertIngredients.length} bahan baku</strong> berada di
              batas minimum atau sudah habis. Segera lakukan restok.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setTab("ingredients");
              setShowLowOnly((v) => !v);
            }}
            className="rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
          >
            {showLowOnly ? "Tampilkan Semua" : "Filter Perlu Restok"}
          </button>
        </div>
      )}

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 rounded-2xl border border-stone-200 bg-white p-1.5">
          <button
            type="button"
            onClick={() => setTab("ingredients")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              tab === "ingredients"
                ? "bg-stone-900 text-white"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Package className="h-4 w-4" />
            Bahan Baku ({ingredients.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("recipes")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              tab === "recipes"
                ? "bg-stone-900 text-white"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            Resep Menu ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("movements")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              tab === "movements"
                ? "bg-stone-900 text-white"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <ArrowDownUp className="h-4 w-4" />
            Riwayat Stok
          </button>
          <button
            type="button"
            onClick={() => setTab("waste")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              tab === "waste"
                ? "bg-stone-900 text-white"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <FlameKindling className="h-4 w-4" />
            Bahan Terbuang ({wasteLogs.length})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-4 w-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari bahan atau menu..."
            className="pl-9 bg-white"
          />
        </div>
      </div>

      {/* TAB 1: BAHAN BAKU */}
      {tab === "ingredients" && (
        <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
          {filteredIngredients.length === 0 ? (
            <div className="py-12 text-center text-sm text-stone-500">
              Belum ada bahan baku. Klik &ldquo;Tambah Bahan Baku&rdquo; untuk
              memulai.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
                  <tr>
                    <th className="px-4 py-3 font-bold">Bahan Baku</th>
                    <th className="px-4 py-3 font-bold">Stok Saat Ini</th>
                    <th className="px-4 py-3 font-bold">Batas Min.</th>
                    <th className="px-4 py-3 font-bold">Harga / Satuan</th>
                    <th className="px-4 py-3 font-bold">Status</th>
                    <th className="px-4 py-3 font-bold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredIngredients.map((ing) => {
                    const isOut = ing.currentStock <= 0;
                    const isLow =
                      !isOut &&
                      ing.minStock > 0 &&
                      ing.currentStock <= ing.minStock;

                    return (
                      <tr key={ing.id} className="hover:bg-stone-50/60">
                        <td className="px-4 py-3">
                          <p className="font-bold text-stone-900">{ing.name}</p>
                          <p className="text-[11px] text-stone-400">
                            Dipakai di {ing.recipeCount ?? 0} resep
                          </p>
                        </td>
                        <td className="px-4 py-3 font-extrabold text-stone-900">
                          {ing.currentStock.toLocaleString("id-ID")} {ing.unit}
                        </td>
                        <td className="px-4 py-3 text-stone-600">
                          {ing.minStock.toLocaleString("id-ID")} {ing.unit}
                        </td>
                        <td className="px-4 py-3 text-stone-700">
                          {formatRupiah(ing.costPerUnit)} / {ing.unit}
                        </td>
                        <td className="px-4 py-3">
                          {isOut ? (
                            <Badge variant="destructive">Habis</Badge>
                          ) : isLow ? (
                            <Badge variant="warning">Menipis</Badge>
                          ) : (
                            <Badge variant="success">Aman</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setStockTarget(ing);
                                setStockMode("IN");
                                setStockModalOpen(true);
                              }}
                            >
                              <PlusCircle className="h-3.5 w-3.5 text-emerald-600" />
                              Restok
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setStockTarget(ing);
                                setStockMode("ADJUSTMENT");
                                setStockModalOpen(true);
                              }}
                            >
                              Opname
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-amber-700 hover:bg-amber-50"
                              onClick={() => {
                                setWasteTarget(ing);
                                setWasteModalOpen(true);
                              }}
                            >
                              Waste
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setEditingIng(ing);
                                setIngModalOpen(true);
                              }}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => handleDeleteIngredient(ing)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: RESEP MENU */}
      {tab === "recipes" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredProducts.map((product) => {
            const margin = product.price - product.estimatedHpp;
            return (
              <div
                key={product.id}
                className="rounded-2xl border border-stone-200 bg-white p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase text-amber-700">
                        {product.categoryName}
                      </span>
                      <h3 className="font-bold text-stone-900 text-base">
                        {product.name}
                      </h3>
                    </div>
                    <Badge
                      variant={
                        product.recipeItems.length > 0 ? "success" : "default"
                      }
                    >
                      {product.recipeItems.length > 0
                        ? `${product.recipeItems.length} bahan`
                        : "Belum ada resep"}
                    </Badge>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
                    <span>
                      Harga Jual:{" "}
                      <strong className="text-stone-900">
                        {formatRupiah(product.price)}
                      </strong>
                    </span>
                    <span>
                      Est. HPP:{" "}
                      <strong className="text-stone-900">
                        {formatRupiah(product.estimatedHpp)}
                      </strong>
                    </span>
                    {product.recipeItems.length > 0 && (
                      <span>
                        Margin:{" "}
                        <strong
                          className={
                            margin >= 0 ? "text-emerald-700" : "text-red-600"
                          }
                        >
                          {formatRupiah(margin)}
                        </strong>
                      </span>
                    )}
                  </div>

                  {product.recipeItems.length > 0 && (
                    <div className="mt-3 rounded-xl bg-stone-50 border border-stone-100 p-2.5 space-y-1">
                      {product.recipeItems.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="text-stone-700">
                            {r.ingredientName}
                          </span>
                          <span className="font-bold text-stone-900">
                            {r.quantity.toLocaleString("id-ID")}{" "}
                            {r.ingredientUnit}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setRecipeModalProduct(product)}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {product.recipeItems.length > 0
                    ? "Edit Resep"
                    : "Atur Resep"}
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: RIWAYAT PERGERAKAN STOK */}
      {tab === "movements" && (
        <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
          {filteredMovements.length === 0 ? (
            <div className="py-12 text-center text-sm text-stone-500">
              Belum ada riwayat pergerakan stok.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
                  <tr>
                    <th className="px-4 py-3 font-bold">Waktu</th>
                    <th className="px-4 py-3 font-bold">Bahan Baku</th>
                    <th className="px-4 py-3 font-bold">Tipe</th>
                    <th className="px-4 py-3 font-bold">Perubahan</th>
                    <th className="px-4 py-3 font-bold">Stok Akhir</th>
                    <th className="px-4 py-3 font-bold">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredMovements.map((m) => {
                    const meta = MOVEMENT_BADGE[m.type];
                    const isPositive = m.quantityChange > 0;
                    return (
                      <tr key={m.id} className="hover:bg-stone-50/60">
                        <td className="px-4 py-3 text-xs text-stone-500 whitespace-nowrap">
                          {formatDateTimeWIB(m.createdAt)}
                        </td>
                        <td className="px-4 py-3 font-bold text-stone-900">
                          {m.ingredientName}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </td>
                        <td
                          className={`px-4 py-3 font-extrabold ${
                            isPositive ? "text-emerald-700" : "text-red-600"
                          }`}
                        >
                          {isPositive ? "+" : ""}
                          {m.quantityChange.toLocaleString("id-ID")}{" "}
                          {m.ingredientUnit}
                        </td>
                        <td className="px-4 py-3 text-stone-700">
                          {m.stockAfter.toLocaleString("id-ID")}{" "}
                          {m.ingredientUnit}
                        </td>
                        <td className="px-4 py-3 text-xs text-stone-500">
                          {m.notes || "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: BAHAN TERBUANG (WASTE TRACKING) */}
      {tab === "waste" && (
        <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
          {filteredWasteLogs.length === 0 ? (
            <div className="py-12 text-center text-sm text-stone-500">
              Belum ada catatan bahan terbuang (waste).
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
                  <tr>
                    <th className="px-4 py-3 font-bold">Waktu</th>
                    <th className="px-4 py-3 font-bold">Bahan Baku</th>
                    <th className="px-4 py-3 font-bold">Jumlah Terbuang</th>
                    <th className="px-4 py-3 font-bold">Estimasi Kerugian</th>
                    <th className="px-4 py-3 font-bold">Alasan &amp; Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredWasteLogs.map((w) => (
                    <tr key={w.id} className="hover:bg-stone-50/60">
                      <td className="px-4 py-3 text-xs text-stone-500 whitespace-nowrap">
                        {formatDateTimeWIB(w.createdAt)}
                      </td>
                      <td className="px-4 py-3 font-bold text-stone-900">
                        {w.ingredientName}
                      </td>
                      <td className="px-4 py-3 font-extrabold text-red-600">
                        -{w.quantityWasted.toLocaleString("id-ID")}{" "}
                        {w.ingredientUnit}
                      </td>
                      <td className="px-4 py-3 font-bold text-stone-800">
                        {formatRupiah(w.estimatedLoss)}
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-600">
                        {w.notes || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODAL TAMBAH / EDIT BAHAN BAKU */}
      {ingModalOpen && (
        <IngredientFormModal
          key={editingIng?.id ?? "new-ing"}
          open={ingModalOpen}
          ingredient={editingIng}
          onClose={() => setIngModalOpen(false)}
          onSaved={async () => {
            setIngModalOpen(false);
            await refreshData();
          }}
        />
      )}

      {/* MODAL RESTOK / OPNAME */}
      {stockModalOpen && stockTarget && (
        <StockAdjustModal
          key={`${stockTarget.id}-${stockMode}`}
          open={stockModalOpen}
          ingredient={stockTarget}
          mode={stockMode}
          onClose={() => setStockModalOpen(false)}
          onSaved={async () => {
            setStockModalOpen(false);
            await refreshData();
          }}
        />
      )}

      {/* MODAL ATUR RESEP MENU */}
      {recipeModalProduct && (
        <RecipeEditorModal
          key={recipeModalProduct.id}
          product={recipeModalProduct}
          ingredients={ingredients}
          onClose={() => setRecipeModalProduct(null)}
          onSaved={async () => {
            setRecipeModalProduct(null);
            await refreshData();
          }}
        />
      )}

      {/* MODAL CATAT BAHAN TERBUANG (WASTE) */}
      {wasteModalOpen && (
        <WasteFormModal
          key={wasteTarget?.id ?? "waste-new"}
          open={wasteModalOpen}
          ingredients={ingredients}
          initialIngredient={wasteTarget}
          onClose={() => setWasteModalOpen(false)}
          onSaved={async () => {
            setWasteModalOpen(false);
            await refreshData();
          }}
        />
      )}
    </div>
  );
}

function IngredientFormModal({
  open,
  ingredient,
  onClose,
  onSaved,
}: {
  open: boolean;
  ingredient: IngredientDTO | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(ingredient?.name ?? "");
  const [unit, setUnit] = useState(ingredient?.unit ?? "gram");
  const [currentStock, setCurrentStock] = useState(
    String(ingredient?.currentStock ?? 0)
  );
  const [minStock, setMinStock] = useState(String(ingredient?.minStock ?? 0));
  const [costPerUnit, setCostPerUnit] = useState(
    String(ingredient?.costPerUnit ?? 0)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const url = ingredient
        ? `/api/admin/inventory/${encodeURIComponent(ingredient.id)}`
        : "/api/admin/inventory";
      const method = ingredient ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          unit,
          currentStock: Number(currentStock),
          minStock: Number(minStock),
          costPerUnit: Number(costPerUnit),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan bahan baku.");
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <form onSubmit={handleSubmit}>
        <DialogHeader onClose={onClose}>
          {ingredient ? "Edit Bahan Baku" : "Tambah Bahan Baku"}
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-stone-700 block mb-1">
                Nama Bahan
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Daging Samcan"
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-stone-700 block mb-1">
                Satuan (Unit)
              </label>
              <Input
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="gram / ml / pcs"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {!ingredient && (
              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">
                  Stok Awal
                </label>
                <Input
                  type="number"
                  step="any"
                  min={0}
                  value={currentStock}
                  onChange={(e) => setCurrentStock(e.target.value)}
                />
              </div>
            )}
            <div>
              <label className="text-xs font-bold text-stone-700 block mb-1">
                Batas Min. Stok
              </label>
              <Input
                type="number"
                step="any"
                min={0}
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
              />
            </div>
            <div className={ingredient ? "col-span-2" : ""}>
              <label className="text-xs font-bold text-stone-700 block mb-1">
                Harga / Satuan (Rp)
              </label>
              <Input
                type="number"
                min={0}
                value={costPerUnit}
                onChange={(e) => setCostPerUnit(e.target.value)}
              />
            </div>
          </div>

          {error && (
            <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl p-2.5">
              {error}
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Menyimpan..." : "Simpan"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

function StockAdjustModal({
  open,
  ingredient,
  mode,
  onClose,
  onSaved,
}: {
  open: boolean;
  ingredient: IngredientDTO | null;
  mode: "IN" | "ADJUSTMENT";
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [quantity, setQuantity] = useState(
    mode === "IN" ? "" : String(ingredient?.currentStock ?? 0)
  );
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ingredient) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/inventory/${encodeURIComponent(ingredient.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "adjust_stock",
            type: mode,
            quantity: Number(quantity),
            notes,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui stok.");
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <form onSubmit={handleSubmit}>
        <DialogHeader onClose={onClose}>
          {mode === "IN"
            ? `Restok: ${ingredient?.name ?? ""}`
            : `Stok Opname: ${ingredient?.name ?? ""}`}
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="rounded-xl bg-stone-50 border border-stone-200 p-3 text-xs text-stone-600">
            Stok saat ini:{" "}
            <strong className="text-stone-900">
              {ingredient?.currentStock.toLocaleString("id-ID")}{" "}
              {ingredient?.unit}
            </strong>
          </div>

          <div>
            <label className="text-xs font-bold text-stone-700 block mb-1">
              {mode === "IN"
                ? `Jumlah Tambahan (${ingredient?.unit ?? ""})`
                : `Stok Fisik Aktual (${ingredient?.unit ?? ""})`}
            </label>
            <Input
              type="number"
              step="any"
              min={mode === "IN" ? 0.001 : 0}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder={mode === "IN" ? "Mis. 5000" : "Mis. 4200"}
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-stone-700 block mb-1">
              Catatan (Opsional)
            </label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                mode === "IN" ? "Belanja pasar pagi" : "Hasil hitung fisik dapur"
              }
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl p-2.5">
              {error}
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Menyimpan..." : "Simpan Stok"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

function RecipeEditorModal({
  product,
  ingredients,
  onClose,
  onSaved,
}: {
  product: ProductWithRecipeDTO | null;
  ingredients: IngredientDTO[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [rows, setRows] = useState<
    Array<{ ingredientId: string; quantity: string }>
  >(
    () =>
      product?.recipeItems.map((r) => ({
        ingredientId: r.ingredientId,
        quantity: String(r.quantity),
      })) ?? []
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ingredientMap = useMemo(
    () => new Map(ingredients.map((i) => [i.id, i])),
    [ingredients]
  );

  const estimatedHpp = useMemo(() => {
    return Math.round(
      rows.reduce((sum, row) => {
        const ing = ingredientMap.get(row.ingredientId);
        const qty = Number(row.quantity) || 0;
        return sum + (ing ? ing.costPerUnit * qty : 0);
      }, 0)
    );
  }, [rows, ingredientMap]);

  const handleAddRow = () => {
    const firstAvailable = ingredients.find(
      (ing) => !rows.some((r) => r.ingredientId === ing.id)
    );
    if (!firstAvailable && ingredients.length === 0) return;
    setRows((prev) => [
      ...prev,
      {
        ingredientId: firstAvailable?.id ?? ingredients[0].id,
        quantity: "1",
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/recipes/${encodeURIComponent(product.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: rows.map((r) => ({
              ingredientId: r.ingredientId,
              quantity: Number(r.quantity),
            })),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan resep.");
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={Boolean(product)} onOpenChange={(v) => { if (!v) onClose(); }}>
      <form onSubmit={handleSubmit}>
        <DialogHeader onClose={onClose}>
          {`Resep: ${product?.name ?? ""}`}
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="flex items-center justify-between rounded-xl bg-stone-50 border border-stone-200 px-3 py-2 text-xs">
            <span className="text-stone-600">
              Harga Jual:{" "}
              <strong className="text-stone-900">
                {formatRupiah(product?.price ?? 0)}
              </strong>
            </span>
            <span className="text-stone-600">
              Estimasi HPP:{" "}
              <strong className="text-amber-700">
                {formatRupiah(estimatedHpp)}
              </strong>
            </span>
          </div>

          {ingredients.length === 0 ? (
            <p className="text-xs text-stone-500 text-center py-4">
              Tambahkan bahan baku terlebih dahulu sebelum membuat resep.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {rows.length === 0 && (
                <p className="text-xs text-stone-400 text-center py-4">
                  Belum ada bahan pada resep ini.
                </p>
              )}
              {rows.map((row, idx) => {
                const selectedIng = ingredientMap.get(row.ingredientId);
                return (
                  <div
                    key={idx}
                    className="flex items-center gap-2 rounded-xl border border-stone-200 p-2"
                  >
                    <select
                      value={row.ingredientId}
                      onChange={(e) =>
                        setRows((prev) =>
                          prev.map((r, i) =>
                            i === idx
                              ? { ...r, ingredientId: e.target.value }
                              : r
                          )
                        )
                      }
                      className="flex-1 h-9 rounded-lg border border-stone-200 bg-white px-2.5 text-xs font-semibold text-stone-800"
                    >
                      {ingredients.map((ing) => (
                        <option key={ing.id} value={ing.id}>
                          {ing.name} ({ing.unit})
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1.5 w-36">
                      <Input
                        type="number"
                        step="any"
                        min={0.001}
                        value={row.quantity}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, quantity: e.target.value } : r
                            )
                          )
                        }
                        className="h-9 text-xs"
                        required
                      />
                      <span className="text-xs font-semibold text-stone-500 shrink-0">
                        {selectedIng?.unit ?? ""}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setRows((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {ingredients.length > 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleAddRow}
              className="w-full"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Bahan ke Resep
            </Button>
          )}

          {error && (
            <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl p-2.5">
              {error}
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Menyimpan..." : "Simpan Resep"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

const WASTE_REASONS = [
  "Basi / Kedaluwarsa",
  "Tumpah / Rusak",
  "Salah Masak",
  "Susut / Pengolahan",
  "Lainnya",
];

function WasteFormModal({
  open,
  ingredients,
  initialIngredient,
  onClose,
  onSaved,
}: {
  open: boolean;
  ingredients: IngredientDTO[];
  initialIngredient: IngredientDTO | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [ingredientId, setIngredientId] = useState(
    initialIngredient?.id ?? ingredients[0]?.id ?? ""
  );
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState(WASTE_REASONS[0]);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedIngredient = useMemo(
    () => ingredients.find((i) => i.id === ingredientId) ?? null,
    [ingredients, ingredientId]
  );

  const estimatedLoss = useMemo(() => {
    const qty = Number(quantity) || 0;
    if (!selectedIngredient || qty <= 0) return 0;
    return Math.round(qty * selectedIngredient.costPerUnit);
  }, [quantity, selectedIngredient]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ingredientId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/inventory/waste", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ingredientId,
          quantity: Number(quantity),
          reason,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mencatat bahan terbuang.");
      }
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <form onSubmit={handleSubmit}>
        <DialogHeader onClose={onClose}>
          Catat Bahan Terbuang (Waste)
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div>
            <label className="text-xs font-bold text-stone-700 block mb-1">
              Bahan Baku
            </label>
            <select
              value={ingredientId}
              onChange={(e) => setIngredientId(e.target.value)}
              className="w-full h-10 rounded-xl border border-stone-200 bg-white px-3 text-sm font-semibold text-stone-800"
            >
              {ingredients.map((ing) => (
                <option key={ing.id} value={ing.id}>
                  {ing.name} (Stok: {ing.currentStock.toLocaleString("id-ID")}{" "}
                  {ing.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-stone-700 block mb-1">
                Jumlah Terbuang ({selectedIngredient?.unit ?? ""})
              </label>
              <Input
                type="number"
                step="any"
                min={0.001}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Mis. 250"
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-stone-700 block mb-1">
                Alasan
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full h-10 rounded-xl border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-800"
              >
                {WASTE_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-stone-700 block mb-1">
              Catatan Tambahan (Opsional)
            </label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Mis. Daging sisa kemarin tidak layak saji"
            />
          </div>

          <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2.5 flex items-center justify-between text-xs">
            <span className="text-red-800 font-semibold">
              Estimasi Nilai Kerugian
            </span>
            <strong className="text-red-700 text-sm">
              {formatRupiah(estimatedLoss)}
            </strong>
          </div>

          {error && (
            <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl p-2.5">
              {error}
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" variant="destructive" disabled={loading}>
            {loading ? "Menyimpan..." : "Catat Waste"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
