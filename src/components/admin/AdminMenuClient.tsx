"use client";

import React, { useState } from "react";
import {
  ChefHat,
  Edit3,
  FolderPlus,
  ImagePlus,
  Plus,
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
import { formatRupiah } from "@/lib/utils";
import type { CategoryDTO, ProductDTO } from "@/types/pos";

export function AdminMenuClient({
  initialCategories,
  initialProducts,
}: {
  initialCategories: CategoryDTO[];
  initialProducts: ProductDTO[];
}) {
  const [categories, setCategories] =
    useState<CategoryDTO[]>(initialCategories);
  const [products, setProducts] = useState<ProductDTO[]>(initialProducts);
  const [selectedCat, setSelectedCat] = useState<string>("ALL");

  const [newCategoryName, setNewCategoryName] = useState("");
  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductDTO | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const refreshCatalog = async () => {
    const res = await fetch("/api/menu", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setCategories(data.categories ?? []);
      setProducts(data.products ?? []);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setErrorMsg(null);
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCategoryName }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Gagal menambah kategori.");
      return;
    }
    setNewCategoryName("");
    await refreshCatalog();
  };

  const handleDeleteCategory = async (id: string) => {
    setErrorMsg(null);
    const res = await fetch(
      `/api/admin/categories?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Gagal menghapus kategori.");
      return;
    }
    await refreshCatalog();
  };

  const handleToggleAvailability = async (product: ProductDTO) => {
    // Optimistic update + Realtime broadcast to customer phones
    const nextVal = !product.isAvailable;
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, isAvailable: nextVal } : p))
    );
    await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: nextVal }),
    });
    await refreshCatalog();
  };

  const handleDeleteProduct = async (id: string) => {
    await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await refreshCatalog();
  };

  const filteredProducts =
    selectedCat === "ALL"
      ? products
      : products.filter((p) => p.categoryId === selectedCat);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-stone-900">
            Manajemen Menu &amp; Kategori
          </h2>
          <p className="text-sm text-stone-500">
            Perubahan ketersediaan (<strong>Tersedia / Habis</strong>) otomatis
            disiarkan secara real-time ke QR Menu pelanggan.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingProduct(null);
            setMenuModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Tambah Menu Baru
        </Button>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Manajemen Kategori */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
            <FolderPlus className="h-4 w-4 text-amber-600" />
            Kategori Menu ({categories.length})
          </div>

          <form onSubmit={handleAddCategory} className="flex items-center gap-2">
            <Input
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Nama kategori baru..."
              className="w-48 sm:w-56 h-9"
            />
            <Button type="submit" size="sm">
              Tambah
            </Button>
          </form>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCat("ALL")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold border cursor-pointer ${
              selectedCat === "ALL"
                ? "bg-stone-900 text-white border-stone-900"
                : "bg-stone-50 text-stone-700 border-stone-200"
            }`}
          >
            Semua ({products.length})
          </button>
          {categories.map((c) => (
            <div
              key={c.id}
              className={`inline-flex items-center gap-2 rounded-full pl-3.5 pr-2 py-1 text-xs font-bold border ${
                selectedCat === c.id
                  ? "bg-amber-600 text-white border-amber-600"
                  : "bg-white text-stone-700 border-stone-200"
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedCat(c.id)}
                className="cursor-pointer"
              >
                {c.name} ({c.productCount ?? 0})
              </button>
              <button
                type="button"
                onClick={() => handleDeleteCategory(c.id)}
                className="rounded-full p-0.5 hover:bg-black/15 cursor-pointer"
                title="Hapus kategori"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Tabel Daftar Menu */}
      <section className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 border-b border-stone-200 text-xs uppercase text-stone-500">
              <tr>
                <th className="px-4 py-3">Menu</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Harga</th>
                <th className="px-4 py-3">Status Real-Time</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredProducts.map((p) => (
                <tr key={p.id} className="hover:bg-stone-50/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-xl bg-amber-50 border border-amber-200/70 flex items-center justify-center overflow-hidden shrink-0">
                        {p.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ChefHat className="h-5 w-5 text-amber-700" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-stone-900">{p.name}</p>
                        {p.description && (
                          <p className="text-xs text-stone-500 truncate max-w-xs">
                            {p.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline">
                      {p.categoryName ||
                        categories.find((c) => c.id === p.categoryId)?.name ||
                        "-"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-extrabold text-stone-800">
                    {formatRupiah(p.price)}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleToggleAvailability(p)}
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-extrabold border transition cursor-pointer ${
                        p.isAvailable
                          ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                          : "bg-red-50 border-red-200 text-red-700 hover:bg-red-100"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          p.isAvailable ? "bg-emerald-500" : "bg-red-500"
                        }`}
                      />
                      {p.isAvailable ? "Tersedia" : "Habis (Klik Aktifkan)"}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingProduct(p);
                          setMenuModalOpen(true);
                        }}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Dialog
        open={menuModalOpen}
        onOpenChange={(isOpen) => !isOpen && setMenuModalOpen(false)}
      >
        {menuModalOpen && (
          <MenuFormModal
            key={editingProduct?.id ?? "new-menu"}
            product={editingProduct}
            categories={categories}
            onClose={() => setMenuModalOpen(false)}
            onSaved={async () => {
              setMenuModalOpen(false);
              await refreshCatalog();
            }}
          />
        )}
      </Dialog>
    </div>
  );
}

function MenuFormModal({
  product,
  categories,
  onClose,
  onSaved,
}: {
  product: ProductDTO | null;
  categories: CategoryDTO[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(product?.name ?? "");
  const [categoryId, setCategoryId] = useState(
    product?.categoryId ?? categories[0]?.id ?? ""
  );
  const [price, setPrice] = useState(String(product?.price ?? 35000));
  const [description, setDescription] = useState(product?.description ?? "");
  const [presetsText, setPresetsText] = useState(
    (product?.notePresets ?? ["Pedas", "Sedang", "Pisah Kuah"]).join(", ")
  );
  const [imageUrl, setImageUrl] = useState<string | null>(
    product?.imageUrl ?? null
  );
  const [isAvailable, setIsAvailable] = useState(product?.isAvailable ?? true);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload gagal.");
      setImageUrl(data.url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload gagal.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);
    try {
      const notePresets = presetsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const url = product
        ? `/api/admin/products/${encodeURIComponent(product.id)}`
        : "/api/admin/products";
      const method = product ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          categoryId,
          price: Number(price || 0),
          description: description || null,
          imageUrl,
          notePresets,
          isAvailable,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan menu.");
      await onSaved();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menyimpan menu.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave}>
      <DialogHeader onClose={onClose}>
        {product ? `Edit Menu — ${product.name}` : "Tambah Menu Baru"}
      </DialogHeader>

      <DialogBody className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-stone-500 mb-1">
              Nama Menu *
            </label>
            <Input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Paket BPK Spesial"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-500 mb-1">
              Kategori *
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-stone-200 bg-white px-3 text-sm text-stone-900 focus:border-amber-500 focus:outline-none"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-stone-500 mb-1">
              Harga (Rp) *
            </label>
            <Input
              type="number"
              required
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
          <div className="flex items-end pb-1">
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-stone-800 cursor-pointer">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="h-4 w-4 accent-amber-600"
              />
              Menu Tersedia (Tidak Habis)
            </label>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-500 mb-1">
            Deskripsi Menu
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
            placeholder="Deskripsi singkat hidangan..."
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-500 mb-1">
            Preset Catatan Cepat (pisahkan dengan koma)
          </label>
          <Input
            value={presetsText}
            onChange={(e) => setPresetsText(e.target.value)}
            placeholder="Bagian Samcan, Pedas, Sedang, Pisah Kuah"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-500 mb-1.5">
            Upload Foto Menu (Maks 2 MB)
          </label>
          <div className="flex items-center gap-3">
            <div className="h-16 w-16 rounded-xl border border-stone-200 bg-stone-50 flex items-center justify-center overflow-hidden shrink-0">
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl}
                  alt="Preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImagePlus className="h-6 w-6 text-stone-400" />
              )}
            </div>
            <div className="flex-1 space-y-1">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="block w-full text-xs text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-50 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-amber-800 hover:file:bg-amber-100 cursor-pointer"
              />
              {isUploading && (
                <p className="text-[11px] text-amber-700 font-semibold">
                  Mengunggah gambar...
                </p>
              )}
            </div>
          </div>
        </div>

        {errorMsg && (
          <p className="text-xs font-semibold text-red-600">{errorMsg}</p>
        )}
      </DialogBody>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Batal
        </Button>
        <Button type="submit" disabled={isSaving || isUploading}>
          {isSaving ? "Menyimpan..." : "Simpan Menu"}
        </Button>
      </DialogFooter>
    </form>
  );
}
