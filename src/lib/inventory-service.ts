import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type {
  IngredientDTO,
  LowStockAlertItemDTO,
  LowStockSummaryDTO,
  ProductWithRecipeDTO,
  StockMovementDTO,
  StockMovementType,
  WasteLogDTO,
} from "@/types/pos";

const hasDatabaseUrl = Boolean(
  process.env.DATABASE_URL &&
    !process.env.DATABASE_URL.includes("[PROJECT_REF]")
);

function roundStock(val: number): number {
  return Math.round(val * 1000) / 1000;
}

// =========================================================
// TRANSACTIONAL STOCK DEDUCTION & RESTORATION HELPERS
// =========================================================

export async function deductStockForOrderTx(
  tx: Prisma.TransactionClient,
  input: {
    orderId: string;
    orderNumber: string;
    items: Array<{ productId: string; quantity: number }>;
  }
) {
  if (!input.items.length) return;

  const productQtyMap = new Map<string, number>();
  for (const item of input.items) {
    if (item.quantity <= 0) continue;
    productQtyMap.set(
      item.productId,
      (productQtyMap.get(item.productId) ?? 0) + item.quantity
    );
  }

  const productIds = Array.from(productQtyMap.keys());
  if (!productIds.length) return;

  const recipeItems = await tx.recipeItem.findMany({
    where: { productId: { in: productIds } },
    include: { ingredient: true },
  });

  if (!recipeItems.length) return;

  // Agregasi kebutuhan tiap bahan baku untuk seluruh item dalam 1 order
  const usageByIngredient = new Map<
    string,
    { ingredient: (typeof recipeItems)[number]["ingredient"]; totalUsed: number }
  >();

  for (const recipe of recipeItems) {
    if (!recipe.ingredient.isActive) continue;
    const orderQty = productQtyMap.get(recipe.productId) ?? 0;
    const used = roundStock(recipe.quantity * orderQty);
    if (used <= 0) continue;

    const existing = usageByIngredient.get(recipe.ingredientId);
    if (existing) {
      existing.totalUsed = roundStock(existing.totalUsed + used);
    } else {
      usageByIngredient.set(recipe.ingredientId, {
        ingredient: recipe.ingredient,
        totalUsed: used,
      });
    }
  }

  for (const [ingredientId, entry] of usageByIngredient.entries()) {
    const stockBefore = entry.ingredient.currentStock;
    const stockAfter = roundStock(stockBefore - entry.totalUsed);

    await tx.ingredient.update({
      where: { id: ingredientId },
      data: { currentStock: stockAfter },
    });

    await tx.stockMovement.create({
      data: {
        ingredientId,
        type: "OUT_ORDER",
        quantityChange: -entry.totalUsed,
        stockBefore,
        stockAfter,
        referenceId: input.orderId,
        notes: `Pemotongan otomatis pesanan ${input.orderNumber}`,
      },
    });
  }
}

export async function adjustStockForOrderItemDeltaTx(
  tx: Prisma.TransactionClient,
  input: {
    orderId: string;
    orderNumber: string;
    productId: string;
    deltaQuantity: number; // positif = tambah porsi, negatif = kurangi/batalkan porsi
  }
) {
  if (input.deltaQuantity === 0) return;

  const recipeItems = await tx.recipeItem.findMany({
    where: { productId: input.productId },
    include: { ingredient: true },
  });

  if (!recipeItems.length) return;

  for (const recipe of recipeItems) {
    if (!recipe.ingredient.isActive) continue;
    // Jika deltaQuantity positif (tambah pesanan), stok berkurang (-).
    // Jika deltaQuantity negatif (kurangi/batal), stok kembali (+).
    const quantityChange = roundStock(-input.deltaQuantity * recipe.quantity);
    if (quantityChange === 0) continue;

    const stockBefore = recipe.ingredient.currentStock;
    const stockAfter = roundStock(stockBefore + quantityChange);

    await tx.ingredient.update({
      where: { id: recipe.ingredientId },
      data: { currentStock: stockAfter },
    });

    await tx.stockMovement.create({
      data: {
        ingredientId: recipe.ingredientId,
        type: quantityChange < 0 ? "OUT_ORDER" : "ADJUSTMENT",
        quantityChange,
        stockBefore,
        stockAfter,
        referenceId: input.orderId,
        notes:
          quantityChange < 0
            ? `Penambahan porsi pada ${input.orderNumber}`
            : `Pengembalian stok (koreksi/batal item) ${input.orderNumber}`,
      },
    });
  }
}

export async function restoreStockForCancelledOrderTx(
  tx: Prisma.TransactionClient,
  input: {
    orderId: string;
    orderNumber: string;
    items: Array<{ productId: string; quantity: number }>;
  }
) {
  if (!input.items.length) return;

  const productQtyMap = new Map<string, number>();
  for (const item of input.items) {
    if (item.quantity <= 0) continue;
    productQtyMap.set(
      item.productId,
      (productQtyMap.get(item.productId) ?? 0) + item.quantity
    );
  }

  const productIds = Array.from(productQtyMap.keys());
  if (!productIds.length) return;

  const recipeItems = await tx.recipeItem.findMany({
    where: { productId: { in: productIds } },
    include: { ingredient: true },
  });

  const restoreByIngredient = new Map<
    string,
    { ingredient: (typeof recipeItems)[number]["ingredient"]; totalRestore: number }
  >();

  for (const recipe of recipeItems) {
    if (!recipe.ingredient.isActive) continue;
    const orderQty = productQtyMap.get(recipe.productId) ?? 0;
    const restored = roundStock(recipe.quantity * orderQty);
    if (restored <= 0) continue;

    const existing = restoreByIngredient.get(recipe.ingredientId);
    if (existing) {
      existing.totalRestore = roundStock(existing.totalRestore + restored);
    } else {
      restoreByIngredient.set(recipe.ingredientId, {
        ingredient: recipe.ingredient,
        totalRestore: restored,
      });
    }
  }

  for (const [ingredientId, entry] of restoreByIngredient.entries()) {
    const stockBefore = entry.ingredient.currentStock;
    const stockAfter = roundStock(stockBefore + entry.totalRestore);

    await tx.ingredient.update({
      where: { id: ingredientId },
      data: { currentStock: stockAfter },
    });

    await tx.stockMovement.create({
      data: {
        ingredientId,
        type: "ADJUSTMENT",
        quantityChange: entry.totalRestore,
        stockBefore,
        stockAfter,
        referenceId: input.orderId,
        notes: `Pengembalian stok pembatalan pesanan ${input.orderNumber}`,
      },
    });
  }
}

// =========================================================
// ADMIN QUERIES & MUTATIONS
// =========================================================

export async function getInventoryOverview(): Promise<{
  ingredients: IngredientDTO[];
  productsWithRecipes: ProductWithRecipeDTO[];
  recentMovements: StockMovementDTO[];
  wasteLogs: WasteLogDTO[];
  totalWasteLoss: number;
}> {
  if (!hasDatabaseUrl) {
    return {
      ingredients: [],
      productsWithRecipes: [],
      recentMovements: [],
      wasteLogs: [],
      totalWasteLoss: 0,
    };
  }

  const [ingredients, products, movements, wasteData] = await Promise.all([
    prisma.ingredient.findMany({
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      include: { _count: { select: { recipeItems: true } } },
    }),
    prisma.product.findMany({
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
      include: {
        category: true,
        recipeItems: {
          include: { ingredient: true },
          orderBy: { ingredient: { name: "asc" } },
        },
      },
    }),
    prisma.stockMovement.findMany({
      take: 50,
      orderBy: { createdAt: "desc" },
      include: { ingredient: true },
    }),
    getWasteLogs(50),
  ]);

  const ingredientDTOs: IngredientDTO[] = ingredients.map((ing) => ({
    id: ing.id,
    name: ing.name,
    unit: ing.unit,
    currentStock: ing.currentStock,
    minStock: ing.minStock,
    costPerUnit: ing.costPerUnit,
    isActive: ing.isActive,
    recipeCount: ing._count.recipeItems,
  }));

  const productsWithRecipes: ProductWithRecipeDTO[] = products.map((p) => {
    const recipeItems = p.recipeItems.map((r) => ({
      id: r.id,
      productId: r.productId,
      ingredientId: r.ingredientId,
      ingredientName: r.ingredient.name,
      ingredientUnit: r.ingredient.unit,
      ingredientCostPerUnit: r.ingredient.costPerUnit,
      quantity: r.quantity,
    }));

    const estimatedHpp = Math.round(
      recipeItems.reduce(
        (sum, r) => sum + r.quantity * r.ingredientCostPerUnit,
        0
      )
    );

    return {
      id: p.id,
      name: p.name,
      categoryName: p.category.name,
      price: p.price,
      isAvailable: p.isAvailable,
      recipeItems,
      estimatedHpp,
    };
  });

  const recentMovements: StockMovementDTO[] = movements.map((m) => ({
    id: m.id,
    ingredientId: m.ingredientId,
    ingredientName: m.ingredient.name,
    ingredientUnit: m.ingredient.unit,
    type: m.type as StockMovementType,
    quantityChange: m.quantityChange,
    stockBefore: m.stockBefore,
    stockAfter: m.stockAfter,
    referenceId: m.referenceId,
    notes: m.notes,
    createdAt: m.createdAt.toISOString(),
  }));

  return {
    ingredients: ingredientDTOs,
    productsWithRecipes,
    recentMovements,
    wasteLogs: wasteData.logs,
    totalWasteLoss: wasteData.totalEstimatedLoss,
  };
}

export async function createIngredient(input: {
  name: string;
  unit: string;
  currentStock?: number;
  minStock?: number;
  costPerUnit?: number;
}): Promise<IngredientDTO> {
  if (!hasDatabaseUrl) {
    throw new Error("Database belum terhubung.");
  }

  const name = input.name.trim();
  const unit = input.unit.trim();
  if (!name) throw new Error("Nama bahan baku wajib diisi.");
  if (!unit) throw new Error("Satuan bahan baku wajib diisi (mis. gram, ml, pcs).");

  const initialStock = roundStock(Math.max(0, Number(input.currentStock ?? 0)));
  const minStock = roundStock(Math.max(0, Number(input.minStock ?? 0)));
  const costPerUnit = Math.max(0, Math.round(Number(input.costPerUnit ?? 0)));

  const duplicate = await prisma.ingredient.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
  });
  if (duplicate) {
    throw new Error(`Bahan baku "${name}" sudah terdaftar.`);
  }

  return prisma.$transaction(async (tx) => {
    const created = await tx.ingredient.create({
      data: {
        name,
        unit,
        currentStock: initialStock,
        minStock,
        costPerUnit,
      },
    });

    if (initialStock > 0) {
      await tx.stockMovement.create({
        data: {
          ingredientId: created.id,
          type: "IN",
          quantityChange: initialStock,
          stockBefore: 0,
          stockAfter: initialStock,
          notes: "Stok awal bahan baku",
        },
      });
    }

    return {
      id: created.id,
      name: created.name,
      unit: created.unit,
      currentStock: created.currentStock,
      minStock: created.minStock,
      costPerUnit: created.costPerUnit,
      isActive: created.isActive,
      recipeCount: 0,
    };
  });
}

export async function updateIngredient(
  id: string,
  input: {
    name?: string;
    unit?: string;
    minStock?: number;
    costPerUnit?: number;
    isActive?: boolean;
  }
): Promise<IngredientDTO> {
  if (!hasDatabaseUrl) {
    throw new Error("Database belum terhubung.");
  }

  const existing = await prisma.ingredient.findUnique({ where: { id } });
  if (!existing) throw new Error("Bahan baku tidak ditemukan.");

  const nextName = input.name !== undefined ? input.name.trim() : existing.name;
  const nextUnit = input.unit !== undefined ? input.unit.trim() : existing.unit;
  if (!nextName) throw new Error("Nama bahan baku tidak boleh kosong.");
  if (!nextUnit) throw new Error("Satuan bahan baku tidak boleh kosong.");

  const updated = await prisma.ingredient.update({
    where: { id },
    data: {
      name: nextName,
      unit: nextUnit,
      minStock:
        input.minStock !== undefined
          ? roundStock(Math.max(0, Number(input.minStock)))
          : existing.minStock,
      costPerUnit:
        input.costPerUnit !== undefined
          ? Math.max(0, Math.round(Number(input.costPerUnit)))
          : existing.costPerUnit,
      isActive: input.isActive !== undefined ? input.isActive : existing.isActive,
    },
    include: { _count: { select: { recipeItems: true } } },
  });

  return {
    id: updated.id,
    name: updated.name,
    unit: updated.unit,
    currentStock: updated.currentStock,
    minStock: updated.minStock,
    costPerUnit: updated.costPerUnit,
    isActive: updated.isActive,
    recipeCount: updated._count.recipeItems,
  };
}

export async function adjustIngredientStock(
  id: string,
  input: {
    type: "IN" | "ADJUSTMENT";
    quantity: number; // Untuk IN: jumlah tambahan (>0). Untuk ADJUSTMENT: stok fisik aktual baru (>=0) atau selisih. Kita gunakan mode "restock" (IN = tambah) dan "opname" (ADJUSTMENT = set stok aktual).
    notes?: string;
  }
): Promise<IngredientDTO> {
  if (!hasDatabaseUrl) {
    throw new Error("Database belum terhubung.");
  }

  return prisma.$transaction(async (tx) => {
    const ingredient = await tx.ingredient.findUnique({
      where: { id },
      include: { _count: { select: { recipeItems: true } } },
    });
    if (!ingredient) throw new Error("Bahan baku tidak ditemukan.");

    const stockBefore = ingredient.currentStock;
    const qty = roundStock(Number(input.quantity));
    if (Number.isNaN(qty)) throw new Error("Jumlah stok tidak valid.");

    let stockAfter: number;
    let quantityChange: number;
    let defaultNote: string;

    if (input.type === "IN") {
      if (qty <= 0) throw new Error("Jumlah restok harus lebih dari 0.");
      stockAfter = roundStock(stockBefore + qty);
      quantityChange = qty;
      defaultNote = "Restok bahan baku";
    } else {
      if (qty < 0) throw new Error("Stok opname tidak boleh negatif.");
      stockAfter = qty;
      quantityChange = roundStock(stockAfter - stockBefore);
      defaultNote = "Penyesuaian stok opname";
    }

    const updated = await tx.ingredient.update({
      where: { id },
      data: { currentStock: stockAfter },
    });

    if (quantityChange !== 0) {
      await tx.stockMovement.create({
        data: {
          ingredientId: id,
          type: input.type,
          quantityChange,
          stockBefore,
          stockAfter,
          notes: input.notes?.trim() || defaultNote,
        },
      });
    }

    return {
      id: updated.id,
      name: updated.name,
      unit: updated.unit,
      currentStock: updated.currentStock,
      minStock: updated.minStock,
      costPerUnit: updated.costPerUnit,
      isActive: updated.isActive,
      recipeCount: ingredient._count.recipeItems,
    };
  });
}

export async function deleteIngredient(id: string): Promise<void> {
  if (!hasDatabaseUrl) {
    throw new Error("Database belum terhubung.");
  }

  const usageCount = await prisma.recipeItem.count({
    where: { ingredientId: id },
  });
  if (usageCount > 0) {
    throw new Error(
      `Bahan baku masih dipakai pada ${usageCount} resep menu. Hapus dari resep terlebih dahulu.`
    );
  }

  await prisma.ingredient.delete({ where: { id } });
}

export async function upsertProductRecipe(
  productId: string,
  items: Array<{ ingredientId: string; quantity: number }>
): Promise<void> {
  if (!hasDatabaseUrl) {
    throw new Error("Database belum terhubung.");
  }

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new Error("Menu tidak ditemukan.");

  const deduped = new Map<string, number>();
  for (const item of items) {
    const qty = roundStock(Number(item.quantity));
    if (!item.ingredientId || Number.isNaN(qty) || qty <= 0) {
      throw new Error("Setiap bahan pada resep harus memiliki takaran lebih dari 0.");
    }
    deduped.set(item.ingredientId, roundStock((deduped.get(item.ingredientId) ?? 0) + qty));
  }

  await prisma.$transaction(async (tx) => {
    await tx.recipeItem.deleteMany({ where: { productId } });

    if (deduped.size > 0) {
      await tx.recipeItem.createMany({
        data: Array.from(deduped.entries()).map(([ingredientId, quantity]) => ({
          productId,
          ingredientId,
          quantity,
        })),
      });
    }
  });
}

export async function getLowStockAlerts(): Promise<LowStockSummaryDTO> {
  if (!hasDatabaseUrl) {
    return {
      outOfStockCount: 0,
      lowStockCount: 0,
      totalAlerts: 0,
      items: [],
    };
  }

  const ingredients = await prisma.ingredient.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      unit: true,
      currentStock: true,
      minStock: true,
    },
    orderBy: { name: "asc" },
  });

  const alerts: LowStockAlertItemDTO[] = [];

  for (const ing of ingredients) {
    if (ing.currentStock <= 0) {
      alerts.push({
        id: ing.id,
        name: ing.name,
        unit: ing.unit,
        currentStock: ing.currentStock,
        minStock: ing.minStock,
        status: "OUT",
      });
    } else if (ing.minStock > 0 && ing.currentStock <= ing.minStock) {
      alerts.push({
        id: ing.id,
        name: ing.name,
        unit: ing.unit,
        currentStock: ing.currentStock,
        minStock: ing.minStock,
        status: "LOW",
      });
    }
  }

  // Urutkan yang sudah habis (OUT) paling atas, lalu rasio stok terendah
  alerts.sort((a, b) => {
    if (a.status !== b.status) return a.status === "OUT" ? -1 : 1;
    const ratioA = a.minStock > 0 ? a.currentStock / a.minStock : 0;
    const ratioB = b.minStock > 0 ? b.currentStock / b.minStock : 0;
    if (ratioA !== ratioB) return ratioA - ratioB;
    return a.name.localeCompare(b.name, "id-ID");
  });

  const outOfStockCount = alerts.filter((a) => a.status === "OUT").length;
  const lowStockCount = alerts.filter((a) => a.status === "LOW").length;

  return {
    outOfStockCount,
    lowStockCount,
    totalAlerts: alerts.length,
    items: alerts,
  };
}

export async function recordIngredientWaste(input: {
  ingredientId: string;
  quantity: number;
  reason: string;
  notes?: string;
}): Promise<IngredientDTO> {
  if (!hasDatabaseUrl) {
    throw new Error("Database belum terhubung.");
  }

  const qty = roundStock(Number(input.quantity));
  if (Number.isNaN(qty) || qty <= 0) {
    throw new Error("Jumlah bahan terbuang harus lebih dari 0.");
  }

  const reason = input.reason.trim() || "Lainnya";
  const extraNote = input.notes?.trim();
  const combinedNotes = extraNote ? `[${reason}] ${extraNote}` : `[${reason}]`;

  return prisma.$transaction(async (tx) => {
    const ingredient = await tx.ingredient.findUnique({
      where: { id: input.ingredientId },
      include: { _count: { select: { recipeItems: true } } },
    });
    if (!ingredient) {
      throw new Error("Bahan baku tidak ditemukan.");
    }

    const stockBefore = ingredient.currentStock;
    const stockAfter = roundStock(stockBefore - qty);

    const updated = await tx.ingredient.update({
      where: { id: input.ingredientId },
      data: { currentStock: stockAfter },
    });

    await tx.stockMovement.create({
      data: {
        ingredientId: input.ingredientId,
        type: "WASTE",
        quantityChange: -qty,
        stockBefore,
        stockAfter,
        notes: combinedNotes,
      },
    });

    return {
      id: updated.id,
      name: updated.name,
      unit: updated.unit,
      currentStock: updated.currentStock,
      minStock: updated.minStock,
      costPerUnit: updated.costPerUnit,
      isActive: updated.isActive,
      recipeCount: ingredient._count.recipeItems,
    };
  });
}

export async function getWasteLogs(limit = 50): Promise<{
  logs: WasteLogDTO[];
  totalEstimatedLoss: number;
}> {
  if (!hasDatabaseUrl) {
    return { logs: [], totalEstimatedLoss: 0 };
  }

  const movements = await prisma.stockMovement.findMany({
    where: { type: "WASTE" },
    take: limit,
    orderBy: { createdAt: "desc" },
    include: { ingredient: true },
  });

  const logs: WasteLogDTO[] = movements.map((m) => {
    const quantityWasted = roundStock(Math.abs(m.quantityChange));
    const estimatedLoss = Math.round(
      quantityWasted * m.ingredient.costPerUnit
    );
    return {
      id: m.id,
      ingredientId: m.ingredientId,
      ingredientName: m.ingredient.name,
      ingredientUnit: m.ingredient.unit,
      quantityWasted,
      estimatedLoss,
      notes: m.notes,
      createdAt: m.createdAt.toISOString(),
    };
  });

  const totalEstimatedLoss = logs.reduce(
    (sum, l) => sum + l.estimatedLoss,
    0
  );

  return { logs, totalEstimatedLoss };
}
