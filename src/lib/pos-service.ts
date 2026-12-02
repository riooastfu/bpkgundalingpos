import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import {
  adjustStockForOrderItemDeltaTx,
  deductStockForOrderTx,
  restoreStockForCancelledOrderTx,
} from "@/lib/inventory-service";

function generateSessionToken(tableNumber: string): string {
  const rand = crypto.randomBytes(4).toString("hex");
  return `ses-${tableNumber}-${rand}`;
}
import type {
  AdminReportsDTO,
  AuthUserDTO,
  BestSellerItemDTO,
  CategoryDTO,
  OrderDTO,
  OrderStatus,
  PaymentMethod,
  PeakHourBucketDTO,
  ProductDTO,
  ProfitLossSummaryDTO,
  ReceiptData,
  ShiftDTO,
  TableOverviewDTO,
  TableSessionDTO,
  TransactionHistoryDTO,
} from "@/types/pos";

const RESTAURANT_INFO = {
  restaurantName: "BPK Gundaling Medan",
  restaurantAddress: "Jl. Jamin Ginting No. 88, Medan, Sumatera Utara",
  restaurantPhone: "061-8219988",
};

const hasDatabaseUrl = Boolean(
  process.env.DATABASE_URL &&
    !process.env.DATABASE_URL.includes("[PROJECT_REF]")
);

// =========================================================
// IN-MEMORY DEMO STORE (Aktif otomatis jika DATABASE_URL belum diset)
// =========================================================

interface DemoUserRecord extends AuthUserDTO {
  password: string;
  pin: string;
}

interface DemoPaymentRecord {
  id: string;
  sessionId: string;
  sessionCode: string;
  tableNumber: string;
  tableName: string;
  shiftId: string;
  cashierName: string;
  method: PaymentMethod;
  amountDue: number;
  amountPaid: number;
  changeAmount: number;
  referenceNumber: string | null;
  paidAt: string;
  items: Array<{
    productId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
    notes: string | null;
  }>;
}

interface DemoStore {
  users: DemoUserRecord[];
  categories: CategoryDTO[];
  products: ProductDTO[];
  tables: Array<{
    id: string;
    tableNumber: string;
    name: string;
    tableToken: string;
    capacity: number;
    isActive: boolean;
  }>;
  sessions: TableSessionDTO[];
  shifts: ShiftDTO[];
  payments: DemoPaymentRecord[];
  orderSeq: number;
  sessionSeq: number;
}

const globalForDemo = globalThis as unknown as {
  __gundalingDemoStoreV2?: DemoStore;
};

function generateTableToken(tableNumber: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `bpk-${tableNumber.toLowerCase()}-${rand}`;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getDemoStore(): DemoStore {
  if (!globalForDemo.__gundalingDemoStoreV2) {
    const users: DemoUserRecord[] = [
      {
        id: "usr-admin-1",
        name: "Pemilik Gundaling",
        email: "admin@bpkgundaling.id",
        role: "ADMIN",
        password: "admin123",
        pin: "9999",
      },
      {
        id: "usr-kasir-1",
        name: "Kasir Utama",
        email: "kasir1@bpkgundaling.id",
        role: "CASHIER",
        password: "kasir123",
        pin: "1234",
      },
    ];

    const categories: CategoryDTO[] = [
      { id: "cat-1", name: "Paket BPK", slug: "paket-bpk", sortOrder: 1, isActive: true },
      { id: "cat-2", name: "Lauk Pauk", slug: "lauk-pauk", sortOrder: 2, isActive: true },
      { id: "cat-3", name: "Sayur & Kuah", slug: "sayur-kuah", sortOrder: 3, isActive: true },
      { id: "cat-4", name: "Minuman", slug: "minuman", sortOrder: 4, isActive: true },
      { id: "cat-5", name: "Tambahan/Ekstra", slug: "tambahan-ekstra", sortOrder: 5, isActive: true },
    ];

    const products: ProductDTO[] = [
      {
        id: "prod-1",
        categoryId: "cat-1",
        categoryName: "Paket BPK",
        name: "Paket BPK Panggang Komplit",
        description:
          "Babi Panggang Karo renyah + nasi putih + daun ubi tumbuk + kuah kaldu + sambal andaliman.",
        price: 48000,
        imageUrl: null,
        isAvailable: true,
        notePresets: ["Bagian Samcan", "Bagian Campur", "Daging Saja", "Pedas", "Sedang", "Pisah Kuah"],
        sortOrder: 1,
      },
      {
        id: "prod-2",
        categoryId: "cat-1",
        categoryName: "Paket BPK",
        name: "Paket BPK Spesial Samcan",
        description:
          "Samcan panggang garing berbumbu khas Karo + nasi + daun ubi tumbuk + kuah sup.",
        price: 55000,
        imageUrl: null,
        isAvailable: true,
        notePresets: ["Garing", "Pedas", "Sedang", "Tidak Pedas", "Pisah Kuah"],
        sortOrder: 2,
      },
      {
        id: "prod-3",
        categoryId: "cat-1",
        categoryName: "Paket BPK",
        name: "Paket Saksang Komplit",
        description:
          "Saksang babi rempah andaliman khas Medan + nasi hangat + sayur daun ubi + kuah sup.",
        price: 48000,
        imageUrl: null,
        isAvailable: true,
        notePresets: ["Pedas", "Sedang", "Pakai Gotah", "Tanpa Gotah"],
        sortOrder: 3,
      },
      {
        id: "prod-4",
        categoryId: "cat-2",
        categoryName: "Lauk Pauk",
        name: "BPK Panggang Porsi Personal",
        description: "1 porsi daging BPK panggang tanpa nasi.",
        price: 40000,
        imageUrl: null,
        isAvailable: true,
        notePresets: ["Bagian Samcan", "Bagian Campur", "Garing", "Pisah Sambal"],
        sortOrder: 1,
      },
      {
        id: "prod-5",
        categoryId: "cat-2",
        categoryName: "Lauk Pauk",
        name: "BPK Panggang Porsi Jumbo",
        description: "Porsi sharing keluarga untuk 2-3 orang.",
        price: 115000,
        imageUrl: null,
        isAvailable: true,
        notePresets: ["Bagian Samcan", "Bagian Campur", "Potong Kecil"],
        sortOrder: 2,
      },
      {
        id: "prod-6",
        categoryId: "cat-2",
        categoryName: "Lauk Pauk",
        name: "Iga Panggang Madu Karo",
        description: "Iga panggang empuk bumbu madu rempah Karo.",
        price: 58000,
        imageUrl: null,
        isAvailable: false,
        notePresets: ["Matang Sempurna", "Sambal Terpisah"],
        sortOrder: 3,
      },
      {
        id: "prod-7",
        categoryId: "cat-3",
        categoryName: "Sayur & Kuah",
        name: "Daun Ubi Tumbuk Khas Karo",
        description: "Daun singkong tumbuk dimasak dengan santan dan kecombrang.",
        price: 15000,
        imageUrl: null,
        isAvailable: true,
        notePresets: ["Hangat", "Tambah Cabe Rawit"],
        sortOrder: 1,
      },
      {
        id: "prod-8",
        categoryId: "cat-3",
        categoryName: "Sayur & Kuah",
        name: "Sup Iga & Sayur Asin",
        description: "Kuah kaldu tulang gurih dengan iga empuk dan sawi asin.",
        price: 32000,
        imageUrl: null,
        isAvailable: true,
        notePresets: ["Pisah Daun Bawang", "Kuah Panas"],
        sortOrder: 2,
      },
      {
        id: "prod-9",
        categoryId: "cat-4",
        categoryName: "Minuman",
        name: "Badak Sarsaparilla Dingin",
        description: "Soda legendaris khas Pematangsiantar / Medan.",
        price: 16000,
        imageUrl: null,
        isAvailable: true,
        notePresets: ["Pakai Es", "Tanpa Es", "Tambah Susu"],
        sortOrder: 1,
      },
      {
        id: "prod-10",
        categoryId: "cat-4",
        categoryName: "Minuman",
        name: "Es Teh Manis Medan",
        description: "Teh pekat wangi khas rumah makan Medan.",
        price: 8000,
        imageUrl: null,
        isAvailable: true,
        notePresets: ["Sedikit Es", "Tawar", "Manis Sedang", "Hangat"],
        sortOrder: 2,
      },
      {
        id: "prod-11",
        categoryId: "cat-4",
        categoryName: "Minuman",
        name: "Jus Martabe",
        description: "Jus markisa segar dicampur terong belanda asli.",
        price: 20000,
        imageUrl: null,
        isAvailable: true,
        notePresets: ["Less Sugar", "Normal Sugar", "Sedikit Es"],
        sortOrder: 3,
      },
      {
        id: "prod-12",
        categoryId: "cat-5",
        categoryName: "Tambahan/Ekstra",
        name: "Nasi Putih Pulen",
        description: "1 porsi nasi putih hangat.",
        price: 8000,
        imageUrl: null,
        isAvailable: true,
        notePresets: ["Setengah Porsi", "Nasi Hangat"],
        sortOrder: 1,
      },
      {
        id: "prod-13",
        categoryId: "cat-5",
        categoryName: "Tambahan/Ekstra",
        name: "Sambal Andaliman Ekstra",
        description: "Sambal segar khas Batak Karo dengan sensasi getar andaliman.",
        price: 6000,
        imageUrl: null,
        isAvailable: true,
        notePresets: ["Ekstra Pedas", "Tanpa Jeruk Nipis"],
        sortOrder: 2,
      },
    ];

    const tables = Array.from({ length: 12 }, (_, idx) => {
      const tableNumber = String(idx + 1).padStart(2, "0");
      return {
        id: `tbl-${tableNumber}`,
        tableNumber,
        name: `Meja ${tableNumber}`,
        tableToken: `bpk-meja-${tableNumber}`,
        capacity: idx < 8 ? 4 : 6,
        isActive: true,
      };
    });

    const now = new Date();
    const tenMinsAgo = new Date(now.getTime() - 10 * 60 * 1000).toISOString();
    const twoMinsAgo = new Date(now.getTime() - 2 * 60 * 1000).toISOString();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
    const twoHoursAgo = new Date(now.getTime() - 120 * 60 * 1000).toISOString();

    const sessions: TableSessionDTO[] = [
      {
        id: "ses-demo-1",
        sessionCode: "BILL-02-0101",
        sessionToken: "ses-02-demo0101",
        tableId: "tbl-02",
        status: "OPEN",
        totalAmount: 120000,
        openedAt: tenMinsAgo,
        closedAt: null,
        orders: [
          {
            id: "ord-demo-1",
            orderNumber: "ORD-0001",
            sessionId: "ses-demo-1",
            tableId: "tbl-02",
            source: "QR_CUSTOMER",
            status: "SERVED",
            subtotal: 104000,
            notes: null,
            createdAt: tenMinsAgo,
            items: [
              {
                id: "oi-demo-1",
                orderId: "ord-demo-1",
                productId: "prod-1",
                productName: "Paket BPK Panggang Komplit",
                unitPrice: 48000,
                quantity: 2,
                subtotal: 96000,
                notes: "Bagian Samcan, Pedas",
                status: "ACTIVE",
              },
              {
                id: "oi-demo-2",
                orderId: "ord-demo-1",
                productId: "prod-10",
                productName: "Es Teh Manis Medan",
                unitPrice: 8000,
                quantity: 1,
                subtotal: 8000,
                notes: "Sedikit Es",
                status: "ACTIVE",
              },
            ],
          },
          {
            id: "ord-demo-2",
            orderNumber: "ORD-0002",
            sessionId: "ses-demo-1",
            tableId: "tbl-02",
            source: "QR_CUSTOMER",
            status: "PENDING",
            subtotal: 16000,
            notes: "Pesanan tambahan",
            createdAt: twoMinsAgo,
            items: [
              {
                id: "oi-demo-3",
                orderId: "ord-demo-2",
                productId: "prod-9",
                productName: "Badak Sarsaparilla Dingin",
                unitPrice: 16000,
                quantity: 1,
                subtotal: 16000,
                notes: "Pakai Es",
                status: "ACTIVE",
              },
            ],
          },
        ],
      },
    ];

    const shifts: ShiftDTO[] = [
      {
        id: "shift-demo-1",
        userId: "usr-kasir-1",
        cashierName: "Kasir Utama",
        status: "OPEN",
        openAmount: 500000,
        expectedCash: null,
        closeAmount: null,
        cashVariance: null,
        notes: null,
        createdAt: new Date(now.getTime() - 3 * 3600 * 1000).toISOString(),
        closedAt: null,
        totalCashPayments: 127000,
        totalNonCashPayments: 131000,
        totalTransactions: 2,
      },
    ];

    const payments: DemoPaymentRecord[] = [
      {
        id: "pay-demo-1",
        sessionId: "ses-hist-1",
        sessionCode: "BILL-01-0098",
        tableNumber: "01",
        tableName: "Meja 01",
        shiftId: "shift-demo-1",
        cashierName: "Kasir Utama",
        method: "CASH",
        amountDue: 127000,
        amountPaid: 150000,
        changeAmount: 23000,
        referenceNumber: null,
        paidAt: twoHoursAgo,
        items: [
          {
            productId: "prod-2",
            name: "Paket BPK Spesial Samcan",
            quantity: 2,
            unitPrice: 55000,
            subtotal: 110000,
            notes: "Garing, Pedas",
          },
          {
            productId: "prod-10",
            name: "Es Teh Manis Medan",
            quantity: 2,
            unitPrice: 8000,
            subtotal: 16000,
            notes: null,
          },
        ],
      },
      {
        id: "pay-demo-2",
        sessionId: "ses-hist-2",
        sessionCode: "BILL-04-0099",
        tableNumber: "04",
        tableName: "Meja 04",
        shiftId: "shift-demo-1",
        cashierName: "Kasir Utama",
        method: "QRIS",
        amountDue: 131000,
        amountPaid: 131000,
        changeAmount: 0,
        referenceNumber: "QRIS-992014",
        paidAt: oneHourAgo,
        items: [
          {
            productId: "prod-5",
            name: "BPK Panggang Porsi Jumbo",
            quantity: 1,
            unitPrice: 115000,
            subtotal: 115000,
            notes: "Bagian Campur",
          },
          {
            productId: "prod-9",
            name: "Badak Sarsaparilla Dingin",
            quantity: 1,
            unitPrice: 16000,
            subtotal: 16000,
            notes: "Pakai Es",
          },
        ],
      },
    ];

    globalForDemo.__gundalingDemoStoreV2 = {
      users,
      categories,
      products,
      tables,
      sessions,
      shifts,
      payments,
      orderSeq: 3,
      sessionSeq: 2,
    };
  }

  return globalForDemo.__gundalingDemoStoreV2;
}

function normalizeTableNumber(raw: string): string {
  const trimmed = decodeURIComponent(raw).trim();
  if (/^\d+$/.test(trimmed)) {
    return trimmed.padStart(2, "0");
  }
  return trimmed.toUpperCase();
}

function recalculateSessionTotalsDemo(session: TableSessionDTO) {
  let total = 0;
  for (const order of session.orders) {
    if (order.status === "CANCELLED") {
      order.subtotal = 0;
      continue;
    }
    let orderSub = 0;
    for (const item of order.items) {
      if (item.status === "ACTIVE") {
        item.subtotal = item.unitPrice * item.quantity;
        orderSub += item.subtotal;
      } else {
        item.subtotal = 0;
      }
    }
    order.subtotal = orderSub;
    total += orderSub;
  }
  session.totalAmount = total;
}

// =========================================================
// AUTHENTICATION (ADMIN & CASHIER)
// =========================================================

export async function authenticateStaff(
  identifier: string,
  secret: string
): Promise<AuthUserDTO | null> {
  const cleanId = identifier.trim().toLowerCase();
  const cleanSecret = secret.trim();
  if (!cleanId || !cleanSecret) return null;

  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    const user = store.users.find(
      (u) =>
        (u.email.toLowerCase() === cleanId ||
          u.name.toLowerCase() === cleanId ||
          u.pin === cleanId) &&
        (u.password === cleanSecret || u.pin === cleanSecret)
    );
    if (!user) return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role === "ADMIN" ? "ADMIN" : "CASHIER",
    };
  }

  const user = await prisma.user.findFirst({
    where: {
      isActive: true,
      role: { in: ["ADMIN", "CASHIER"] },
      OR: [{ email: cleanId }, { pin: cleanId }],
    },
  });

  if (!user) return null;
  const passwordValid =
    user.passwordHash === cleanSecret || user.pin === cleanSecret;
  if (!passwordValid) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role === "ADMIN" ? "ADMIN" : "CASHIER",
  };
}

// =========================================================
// PUBLIC MENU & TABLE QUERIES
// =========================================================

export async function getMenuCatalog(): Promise<{
  categories: CategoryDTO[];
  products: ProductDTO[];
}> {
  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    const catMap = new Map(store.categories.map((c) => [c.id, c.name]));
    return {
      categories: store.categories.map((c) => ({
        ...c,
        productCount: store.products.filter((p) => p.categoryId === c.id).length,
      })),
      products: store.products.map((p) => ({
        ...p,
        categoryName: catMap.get(p.categoryId) ?? "",
      })),
    };
  }

  const [categories, products] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { products: true } } },
    }),
    prisma.product.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { category: true },
    }),
  ]);

  return {
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      sortOrder: c.sortOrder,
      isActive: c.isActive,
      productCount: c._count.products,
    })),
    products: products.map((p) => ({
      id: p.id,
      categoryId: p.categoryId,
      categoryName: p.category.name,
      name: p.name,
      description: p.description,
      price: p.price,
      imageUrl: p.imageUrl,
      isAvailable: p.isAvailable,
      notePresets: p.notePresets,
      sortOrder: p.sortOrder,
    })),
  };
}

export async function getCustomerTableState(rawTableParam: string): Promise<{
  table: {
    id: string;
    tableNumber: string;
    name: string;
    tableToken: string;
    capacity: number;
    isActive: boolean;
  } | null;
  activeSession: TableSessionDTO | null;
  sessionStatus: "OPEN" | "EXPIRED" | "NOT_FOUND";
}> {
  const normalized = normalizeTableNumber(rawTableParam);

  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    const matchedSession =
      store.sessions.find((s) => s.sessionToken === rawTableParam) ?? null;

    if (matchedSession) {
      const table =
        store.tables.find((t) => t.id === matchedSession.tableId) ?? null;
      if (!table) {
        return { table: null, activeSession: null, sessionStatus: "NOT_FOUND" };
      }
      if (matchedSession.status !== "OPEN") {
        return { table, activeSession: null, sessionStatus: "EXPIRED" };
      }
      return {
        table,
        activeSession: matchedSession,
        sessionStatus: "OPEN",
      };
    }

    const staticTable =
      store.tables.find(
        (t) =>
          t.tableToken === rawTableParam ||
          t.tableNumber === normalized ||
          t.tableNumber === rawTableParam
      ) ?? null;

    if (staticTable) {
      return {
        table: staticTable,
        activeSession: null,
        sessionStatus: "EXPIRED",
      };
    }

    return { table: null, activeSession: null, sessionStatus: "NOT_FOUND" };
  }

  const sessionByToken = await prisma.tableSession.findUnique({
    where: { sessionToken: rawTableParam },
    include: {
      table: true,
      orders: {
        orderBy: { createdAt: "desc" },
        include: {
          items: { orderBy: { createdAt: "asc" } },
        },
      },
    },
  });

  if (sessionByToken) {
    const tableDto = {
      id: sessionByToken.table.id,
      tableNumber: sessionByToken.table.tableNumber,
      name: sessionByToken.table.name,
      tableToken: sessionByToken.table.tableToken,
      capacity: sessionByToken.table.capacity,
      isActive: sessionByToken.table.isActive,
    };

    if (sessionByToken.status !== "OPEN") {
      return {
        table: tableDto,
        activeSession: null,
        sessionStatus: "EXPIRED",
      };
    }

    return {
      table: tableDto,
      sessionStatus: "OPEN",
      activeSession: {
        id: sessionByToken.id,
        sessionCode: sessionByToken.sessionCode,
        sessionToken: sessionByToken.sessionToken,
        tableId: sessionByToken.tableId,
        status: sessionByToken.status,
        totalAmount: sessionByToken.totalAmount,
        openedAt: sessionByToken.openedAt.toISOString(),
        closedAt: sessionByToken.closedAt?.toISOString() ?? null,
        orders: sessionByToken.orders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          sessionId: o.sessionId,
          tableId: o.tableId,
          source: o.source,
          status: o.status,
          subtotal: o.subtotal,
          notes: o.notes,
          createdAt: o.createdAt.toISOString(),
          items: o.items.map((i) => ({
            id: i.id,
            orderId: i.orderId,
            productId: i.productId,
            productName: i.productName,
            unitPrice: i.unitPrice,
            quantity: i.quantity,
            subtotal: i.subtotal,
            notes: i.notes,
            status: i.status,
          })),
        })),
      },
    };
  }

  const staticTable = await prisma.table.findFirst({
    where: {
      OR: [{ tableToken: rawTableParam }, { tableNumber: normalized }],
    },
  });

  if (staticTable) {
    return {
      table: {
        id: staticTable.id,
        tableNumber: staticTable.tableNumber,
        name: staticTable.name,
        tableToken: staticTable.tableToken,
        capacity: staticTable.capacity,
        isActive: staticTable.isActive,
      },
      activeSession: null,
      sessionStatus: "EXPIRED",
    };
  }

  return { table: null, activeSession: null, sessionStatus: "NOT_FOUND" };
}

// =========================================================
// ORDER CREATION (MERGE KE OPEN BILL MEJA)
// =========================================================

export interface CreateOrderInput {
  tableNumberOrToken: string;
  source: "QR_CUSTOMER" | "CASHIER_MANUAL";
  orderNotes?: string;
  createdById?: string;
  items: Array<{
    productId: string;
    quantity: number;
    notes?: string;
  }>;
}

export async function createTableOrder(input: CreateOrderInput): Promise<{
  order: OrderDTO;
  session: TableSessionDTO;
  tableNumber: string;
}> {
  if (!input.items.length) {
    throw new Error("Keranjang pesanan kosong.");
  }

  const normalized = normalizeTableNumber(input.tableNumberOrToken);

  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    let table: (typeof store.tables)[number] | undefined;
    let session: TableSessionDTO | undefined;

    if (input.source === "QR_CUSTOMER") {
      session = store.sessions.find(
        (s) =>
          s.sessionToken === input.tableNumberOrToken && s.status === "OPEN"
      );
      if (!session) {
        throw new Error(
          "Sesi QR meja tidak valid atau sudah ditutup. Silakan minta QR baru ke kasir."
        );
      }
      table = store.tables.find((t) => t.id === session!.tableId);
      if (!table || !table.isActive) {
        throw new Error("Meja tidak ditemukan atau sedang nonaktif.");
      }
    } else {
      table = store.tables.find(
        (t) =>
          t.tableToken === input.tableNumberOrToken ||
          t.tableNumber === normalized
      );
      if (!table || !table.isActive) {
        throw new Error("Meja tidak ditemukan atau sedang nonaktif.");
      }

      session = store.sessions.find(
        (s) => s.tableId === table!.id && s.status === "OPEN"
      );

      if (!session) {
        const seq = String(store.sessionSeq++).padStart(4, "0");
        session = {
          id: `ses-${Date.now()}`,
          sessionCode: `BILL-${table.tableNumber}-${seq}`,
          sessionToken: generateSessionToken(table.tableNumber),
          tableId: table.id,
          status: "OPEN",
          totalAmount: 0,
          openedAt: new Date().toISOString(),
          closedAt: null,
          orders: [],
        };
        store.sessions.push(session);
      }
    }

    const orderId = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const orderNum = `ORD-${String(store.orderSeq++).padStart(4, "0")}`;

    const builtItems = input.items.map((reqItem, index) => {
      const product = store.products.find((p) => p.id === reqItem.productId);
      if (!product) {
        throw new Error(`Menu tidak ditemukan (${reqItem.productId})`);
      }
      if (!product.isAvailable) {
        throw new Error(`Maaf, menu "${product.name}" sedang habis.`);
      }
      const qty = Math.max(1, Math.floor(reqItem.quantity));
      return {
        id: `oi-${Date.now()}-${index}`,
        orderId,
        productId: product.id,
        productName: product.name,
        unitPrice: product.price,
        quantity: qty,
        subtotal: product.price * qty,
        notes: reqItem.notes?.trim() || null,
        status: "ACTIVE" as const,
      };
    });

    const newOrder: OrderDTO = {
      id: orderId,
      orderNumber: orderNum,
      sessionId: session.id,
      tableId: table.id,
      source: input.source,
      status: input.source === "CASHIER_MANUAL" ? "PROCESSING" : "PENDING",
      subtotal: builtItems.reduce((sum, i) => sum + i.subtotal, 0),
      notes: input.orderNotes?.trim() || null,
      createdAt: new Date().toISOString(),
      items: builtItems,
    };

    session.orders.unshift(newOrder);
    recalculateSessionTotalsDemo(session);

    return { order: newOrder, session, tableNumber: table.tableNumber };
  }

  return prisma.$transaction(async (tx) => {
    let table;
    let session;

    if (input.source === "QR_CUSTOMER") {
      const existingSession = await tx.tableSession.findUnique({
        where: { sessionToken: input.tableNumberOrToken },
        include: { table: true },
      });
      if (!existingSession || existingSession.status !== "OPEN") {
        throw new Error(
          "Sesi QR meja tidak valid atau sudah ditutup. Silakan minta QR baru ke kasir."
        );
      }
      table = existingSession.table;
      if (!table.isActive) {
        throw new Error("Meja sedang nonaktif.");
      }
      session = existingSession;
    } else {
      table = await tx.table.findFirst({
        where: {
          OR: [
            { tableToken: input.tableNumberOrToken },
            { tableNumber: normalized },
          ],
        },
      });

      if (!table || !table.isActive) {
        throw new Error("Meja tidak ditemukan atau sedang nonaktif.");
      }

      session = await tx.tableSession.findFirst({
        where: { tableId: table.id, status: "OPEN" },
      });
    }

    const productIds = input.items.map((i) => i.productId);
    const products = await tx.product.findMany({
      where: { id: { in: productIds } },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    const orderItemsData = input.items.map((reqItem) => {
      const product = productMap.get(reqItem.productId);
      if (!product) {
        throw new Error(`Menu tidak ditemukan (${reqItem.productId})`);
      }
      if (!product.isAvailable) {
        throw new Error(`Maaf, menu "${product.name}" sedang habis.`);
      }
      const quantity = Math.max(1, Math.floor(reqItem.quantity));
      return {
        productId: product.id,
        productName: product.name,
        unitPrice: product.price,
        quantity,
        subtotal: product.price * quantity,
        notes: reqItem.notes?.trim() || null,
      };
    });

    const orderSubtotal = orderItemsData.reduce((sum, i) => sum + i.subtotal, 0);

    if (!session) {
      const suffix = Date.now().toString().slice(-4);
      session = await tx.tableSession.create({
        data: {
          sessionCode: `BILL-${table.tableNumber}-${suffix}`,
          sessionToken: generateSessionToken(table.tableNumber),
          tableId: table.id,
          status: "OPEN",
          totalAmount: 0,
        },
      });
    }

    const orderSuffix = Date.now().toString().slice(-5);
    const createdOrder = await tx.order.create({
      data: {
        orderNumber: `ORD-${table.tableNumber}-${orderSuffix}`,
        sessionId: session.id,
        tableId: table.id,
        source: input.source,
        status: input.source === "CASHIER_MANUAL" ? "PROCESSING" : "PENDING",
        subtotal: orderSubtotal,
        notes: input.orderNotes?.trim() || null,
        createdById: input.createdById ?? null,
        items: { create: orderItemsData },
      },
      include: { items: true },
    });

    await deductStockForOrderTx(tx, {
      orderId: createdOrder.id,
      orderNumber: createdOrder.orderNumber,
      items: orderItemsData.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
      })),
    });

    const updatedSession = await tx.tableSession.update({
      where: { id: session.id },
      data: { totalAmount: { increment: orderSubtotal } },
      include: {
        orders: {
          orderBy: { createdAt: "desc" },
          include: { items: true },
        },
      },
    });

    await tx.table.update({
      where: { id: table.id },
      data: { status: "OCCUPIED" },
    });

    return {
      tableNumber: table.tableNumber,
      order: {
        id: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        sessionId: createdOrder.sessionId,
        tableId: createdOrder.tableId,
        source: createdOrder.source,
        status: createdOrder.status,
        subtotal: createdOrder.subtotal,
        notes: createdOrder.notes,
        createdAt: createdOrder.createdAt.toISOString(),
        items: createdOrder.items.map((i) => ({
          id: i.id,
          orderId: i.orderId,
          productId: i.productId,
          productName: i.productName,
          unitPrice: i.unitPrice,
          quantity: i.quantity,
          subtotal: i.subtotal,
          notes: i.notes,
          status: i.status,
        })),
      },
      session: {
        id: updatedSession.id,
        sessionCode: updatedSession.sessionCode,
        sessionToken: updatedSession.sessionToken,
        tableId: updatedSession.tableId,
        status: updatedSession.status,
        totalAmount: updatedSession.totalAmount,
        openedAt: updatedSession.openedAt.toISOString(),
        closedAt: updatedSession.closedAt?.toISOString() ?? null,
        orders: updatedSession.orders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          sessionId: o.sessionId,
          tableId: o.tableId,
          source: o.source,
          status: o.status,
          subtotal: o.subtotal,
          notes: o.notes,
          createdAt: o.createdAt.toISOString(),
          items: o.items.map((i) => ({
            id: i.id,
            orderId: i.orderId,
            productId: i.productId,
            productName: i.productName,
            unitPrice: i.unitPrice,
            quantity: i.quantity,
            subtotal: i.subtotal,
            notes: i.notes,
            status: i.status,
          })),
        })),
      },
    };
  });
}

// =========================================================
// KASIR OPERATIONS
// =========================================================

export async function getCashierTablesOverview(): Promise<TableOverviewDTO[]> {
  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    return store.tables.map((t) => {
      const activeSession =
        store.sessions.find((s) => s.tableId === t.id && s.status === "OPEN") ??
        null;
      const pendingOrdersCount = activeSession
        ? activeSession.orders.filter((o) => o.status === "PENDING").length
        : 0;

      const visualStatus = !t.isActive
        ? "DISABLED"
        : pendingOrdersCount > 0
          ? "NEW_ORDER"
          : activeSession
            ? "OPEN_BILL"
            : "EMPTY";

      return {
        ...t,
        visualStatus,
        activeSession,
        pendingOrdersCount,
      };
    });
  }

  const tables = await prisma.table.findMany({
    orderBy: { tableNumber: "asc" },
    include: {
      sessions: {
        where: { status: "OPEN" },
        take: 1,
        include: {
          orders: {
            orderBy: { createdAt: "desc" },
            include: { items: { orderBy: { createdAt: "asc" } } },
          },
        },
      },
    },
  });

  return tables.map((t) => {
    const s = t.sessions[0] ?? null;
    const activeSession: TableSessionDTO | null = s
      ? {
          id: s.id,
          sessionCode: s.sessionCode,
          sessionToken: s.sessionToken,
          tableId: s.tableId,
          status: s.status,
          totalAmount: s.totalAmount,
          openedAt: s.openedAt.toISOString(),
          closedAt: s.closedAt?.toISOString() ?? null,
          orders: s.orders.map((o) => ({
            id: o.id,
            orderNumber: o.orderNumber,
            sessionId: o.sessionId,
            tableId: o.tableId,
            source: o.source,
            status: o.status,
            subtotal: o.subtotal,
            notes: o.notes,
            createdAt: o.createdAt.toISOString(),
            items: o.items.map((i) => ({
              id: i.id,
              orderId: i.orderId,
              productId: i.productId,
              productName: i.productName,
              unitPrice: i.unitPrice,
              quantity: i.quantity,
              subtotal: i.subtotal,
              notes: i.notes,
              status: i.status,
            })),
          })),
        }
      : null;

    const pendingOrdersCount = activeSession
      ? activeSession.orders.filter((o) => o.status === "PENDING").length
      : 0;

    const visualStatus = !t.isActive
      ? "DISABLED"
      : pendingOrdersCount > 0
        ? "NEW_ORDER"
        : activeSession
          ? "OPEN_BILL"
          : "EMPTY";

    return {
      id: t.id,
      tableNumber: t.tableNumber,
      name: t.name,
      tableToken: t.tableToken,
      capacity: t.capacity,
      isActive: t.isActive,
      visualStatus,
      activeSession,
      pendingOrdersCount,
    };
  });
}

export async function openTableSession(tableIdOrNumber: string): Promise<{
  session: TableSessionDTO;
  tableNumber: string;
  tableName: string;
}> {
  const normalized = normalizeTableNumber(tableIdOrNumber);

  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    const table = store.tables.find(
      (t) => t.id === tableIdOrNumber || t.tableNumber === normalized
    );
    if (!table || !table.isActive) {
      throw new Error("Meja tidak ditemukan atau sedang nonaktif.");
    }

    let session = store.sessions.find(
      (s) => s.tableId === table.id && s.status === "OPEN"
    );

    if (!session) {
      const seq = String(store.sessionSeq++).padStart(4, "0");
      session = {
        id: `ses-${Date.now()}`,
        sessionCode: `BILL-${table.tableNumber}-${seq}`,
        sessionToken: generateSessionToken(table.tableNumber),
        tableId: table.id,
        status: "OPEN",
        totalAmount: 0,
        openedAt: new Date().toISOString(),
        closedAt: null,
        orders: [],
      };
      store.sessions.push(session);
    } else if (!session.sessionToken) {
      session.sessionToken = generateSessionToken(table.tableNumber);
    }

    return {
      session,
      tableNumber: table.tableNumber,
      tableName: table.name,
    };
  }

  const table = await prisma.table.findFirst({
    where: {
      OR: [{ id: tableIdOrNumber }, { tableNumber: normalized }],
    },
  });

  if (!table || !table.isActive) {
    throw new Error("Meja tidak ditemukan atau sedang nonaktif.");
  }

  let session = await prisma.tableSession.findFirst({
    where: { tableId: table.id, status: "OPEN" },
    include: {
      orders: {
        orderBy: { createdAt: "desc" },
        include: { items: { orderBy: { createdAt: "asc" } } },
      },
    },
  });

  if (!session) {
    const suffix = Date.now().toString().slice(-4);
    session = await prisma.tableSession.create({
      data: {
        sessionCode: `BILL-${table.tableNumber}-${suffix}`,
        sessionToken: generateSessionToken(table.tableNumber),
        tableId: table.id,
        status: "OPEN",
        totalAmount: 0,
      },
      include: {
        orders: {
          orderBy: { createdAt: "desc" },
          include: { items: { orderBy: { createdAt: "asc" } } },
        },
      },
    });
  } else if (!session.sessionToken) {
    session = await prisma.tableSession.update({
      where: { id: session.id },
      data: { sessionToken: generateSessionToken(table.tableNumber) },
      include: {
        orders: {
          orderBy: { createdAt: "desc" },
          include: { items: { orderBy: { createdAt: "asc" } } },
        },
      },
    });
  }

  await prisma.table.update({
    where: { id: table.id },
    data: { status: "OCCUPIED" },
  });

  return {
    tableNumber: table.tableNumber,
    tableName: table.name,
    session: {
      id: session.id,
      sessionCode: session.sessionCode,
      sessionToken: session.sessionToken,
      tableId: session.tableId,
      status: session.status,
      totalAmount: session.totalAmount,
      openedAt: session.openedAt.toISOString(),
      closedAt: session.closedAt?.toISOString() ?? null,
      orders: session.orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        sessionId: o.sessionId,
        tableId: o.tableId,
        source: o.source,
        status: o.status,
        subtotal: o.subtotal,
        notes: o.notes,
        createdAt: o.createdAt.toISOString(),
        items: o.items.map((i) => ({
          id: i.id,
          orderId: i.orderId,
          productId: i.productId,
          productName: i.productName,
          unitPrice: i.unitPrice,
          quantity: i.quantity,
          subtotal: i.subtotal,
          notes: i.notes,
          status: i.status,
        })),
      })),
    },
  };
}

export async function closeTableSession(sessionId: string): Promise<{
  tableNumber: string;
}> {
  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    const session = store.sessions.find(
      (s) => s.id === sessionId && s.status === "OPEN"
    );
    if (!session) {
      throw new Error("Sesi meja tidak ditemukan atau sudah ditutup.");
    }
    session.status = "CANCELLED";
    session.closedAt = new Date().toISOString();
    const table = store.tables.find((t) => t.id === session.tableId);
    return { tableNumber: table?.tableNumber ?? "" };
  }

  return prisma.$transaction(async (tx) => {
    const session = await tx.tableSession.findUnique({
      where: { id: sessionId },
      include: { table: true },
    });
    if (!session || session.status !== "OPEN") {
      throw new Error("Sesi meja tidak ditemukan atau sudah ditutup.");
    }

    await tx.tableSession.update({
      where: { id: session.id },
      data: {
        status: "CANCELLED",
        closedAt: new Date(),
      },
    });

    await tx.table.update({
      where: { id: session.tableId },
      data: { status: "AVAILABLE" },
    });

    return { tableNumber: session.table.tableNumber };
  });
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    for (const ses of store.sessions) {
      const ord = ses.orders.find((o) => o.id === orderId);
      if (ord) {
        ord.status = status;
        recalculateSessionTotalsDemo(ses);
        return ord;
      }
    }
    throw new Error("Order tidak ditemukan.");
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: { where: { status: "ACTIVE" } } },
    });
    if (!existing) {
      throw new Error("Order tidak ditemukan.");
    }

    const updated = await tx.order.update({
      where: { id: orderId },
      data: { status },
    });

    if (existing.status !== "CANCELLED" && status === "CANCELLED") {
      await restoreStockForCancelledOrderTx(tx, {
        orderId: existing.id,
        orderNumber: existing.orderNumber,
        items: existing.items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
        })),
      });
    }

    return updated;
  });
}

export async function updateOrderItemQuantity(
  itemId: string,
  quantity: number,
  notes?: string
) {
  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    for (const ses of store.sessions) {
      for (const ord of ses.orders) {
        const item = ord.items.find((i) => i.id === itemId);
        if (item) {
          if (quantity <= 0) {
            item.status = "CANCELLED";
            item.quantity = 0;
          } else {
            item.status = "ACTIVE";
            item.quantity = quantity;
          }
          if (notes !== undefined) {
            item.notes = notes.trim() || null;
          }
          recalculateSessionTotalsDemo(ses);
          return ses;
        }
      }
    }
    throw new Error("Item pesanan tidak ditemukan.");
  }

  return prisma.$transaction(async (tx) => {
    const item = await tx.orderItem.findUnique({
      where: { id: itemId },
      include: { order: true },
    });
    if (!item) throw new Error("Item pesanan tidak ditemukan.");

    const oldQty = item.status === "ACTIVE" ? item.quantity : 0;
    const nextQty = quantity <= 0 ? 0 : Math.floor(quantity);
    const deltaQty = nextQty - oldQty;

    if (nextQty <= 0) {
      await tx.orderItem.update({
        where: { id: itemId },
        data: { status: "CANCELLED", quantity: 0, subtotal: 0 },
      });
    } else {
      await tx.orderItem.update({
        where: { id: itemId },
        data: {
          status: "ACTIVE",
          quantity: nextQty,
          subtotal: item.unitPrice * nextQty,
          notes: notes !== undefined ? notes.trim() || null : item.notes,
        },
      });
    }

    if (deltaQty !== 0 && item.order.status !== "CANCELLED") {
      await adjustStockForOrderItemDeltaTx(tx, {
        orderId: item.orderId,
        orderNumber: item.order.orderNumber,
        productId: item.productId,
        deltaQuantity: deltaQty,
      });
    }

    const activeOrderItems = await tx.orderItem.findMany({
      where: { orderId: item.orderId, status: "ACTIVE" },
    });
    const orderSubtotal = activeOrderItems.reduce((s, i) => s + i.subtotal, 0);
    await tx.order.update({
      where: { id: item.orderId },
      data: { subtotal: orderSubtotal },
    });

    const activeSessionOrders = await tx.order.findMany({
      where: { sessionId: item.order.sessionId, status: { not: "CANCELLED" } },
    });
    const sessionTotal = activeSessionOrders.reduce((s, o) => s + o.subtotal, 0);
    return tx.tableSession.update({
      where: { id: item.order.sessionId },
      data: { totalAmount: sessionTotal },
    });
  });
}

export async function getActiveShift(): Promise<ShiftDTO | null> {
  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    return store.shifts.find((s) => s.status === "OPEN") ?? null;
  }

  const shift = await prisma.shift.findFirst({
    where: { status: "OPEN" },
    orderBy: { createdAt: "desc" },
    include: {
      user: true,
      payments: { where: { status: "PAID" } },
    },
  });

  if (!shift) return null;

  const totalCashPayments = shift.payments
    .filter((p) => p.method === "CASH")
    .reduce((sum, p) => sum + p.amountDue, 0);
  const totalNonCashPayments = shift.payments
    .filter((p) => p.method !== "CASH")
    .reduce((sum, p) => sum + p.amountDue, 0);

  return {
    id: shift.id,
    userId: shift.userId,
    cashierName: shift.user.name,
    status: shift.status,
    openAmount: shift.openAmount,
    expectedCash: shift.expectedCash,
    closeAmount: shift.closeAmount,
    cashVariance: shift.cashVariance,
    notes: shift.notes,
    createdAt: shift.createdAt.toISOString(),
    closedAt: shift.closedAt?.toISOString() ?? null,
    totalCashPayments,
    totalNonCashPayments,
    totalTransactions: shift.payments.length,
  };
}

export async function openCashierShift(
  openAmount: number,
  cashierName = "Kasir Utama",
  userId?: string
): Promise<ShiftDTO> {
  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    const existing = store.shifts.find((s) => s.status === "OPEN");
    if (existing) return existing;

    const shift: ShiftDTO = {
      id: `shift-${Date.now()}`,
      userId: userId || "usr-kasir-1",
      cashierName,
      status: "OPEN",
      openAmount: Math.max(0, openAmount),
      expectedCash: null,
      closeAmount: null,
      cashVariance: null,
      notes: null,
      createdAt: new Date().toISOString(),
      closedAt: null,
      totalCashPayments: 0,
      totalNonCashPayments: 0,
      totalTransactions: 0,
    };
    store.shifts.unshift(shift);
    return shift;
  }

  const existing = await getActiveShift();
  if (existing) return existing;

  let user = userId
    ? await prisma.user.findUnique({ where: { id: userId } })
    : null;
  if (!user) {
    user = await prisma.user.findFirst({
      where: { role: { in: ["CASHIER", "ADMIN"] }, isActive: true },
    });
  }
  if (!user) {
    user = await prisma.user.create({
      data: {
        name: cashierName,
        email: "kasir1@bpkgundaling.id",
        role: "CASHIER",
      },
    });
  }

  const created = await prisma.shift.create({
    data: {
      userId: user.id,
      openAmount: Math.max(0, openAmount),
      status: "OPEN",
    },
    include: { user: true },
  });

  return {
    id: created.id,
    userId: created.userId,
    cashierName: created.user.name,
    status: created.status,
    openAmount: created.openAmount,
    expectedCash: null,
    closeAmount: null,
    cashVariance: null,
    notes: null,
    createdAt: created.createdAt.toISOString(),
    closedAt: null,
    totalCashPayments: 0,
    totalNonCashPayments: 0,
    totalTransactions: 0,
  };
}

export async function closeCashierShift(
  shiftId: string,
  closeAmount: number,
  notes?: string
): Promise<ShiftDTO> {
  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    const shift = store.shifts.find((s) => s.id === shiftId);
    if (!shift || shift.status !== "OPEN") {
      throw new Error("Shift aktif tidak ditemukan.");
    }
    const expectedCash = shift.openAmount + shift.totalCashPayments;
    shift.status = "CLOSED";
    shift.expectedCash = expectedCash;
    shift.closeAmount = closeAmount;
    shift.cashVariance = closeAmount - expectedCash;
    shift.notes = notes?.trim() || null;
    shift.closedAt = new Date().toISOString();
    return shift;
  }

  const shift = await prisma.shift.findUnique({
    where: { id: shiftId },
    include: {
      user: true,
      payments: { where: { status: "PAID" } },
    },
  });

  if (!shift || shift.status !== "OPEN") {
    throw new Error("Shift aktif tidak ditemukan.");
  }

  const totalCashPayments = shift.payments
    .filter((p) => p.method === "CASH")
    .reduce((sum, p) => sum + p.amountDue, 0);
  const totalNonCashPayments = shift.payments
    .filter((p) => p.method !== "CASH")
    .reduce((sum, p) => sum + p.amountDue, 0);

  const expectedCash = shift.openAmount + totalCashPayments;
  const cashVariance = closeAmount - expectedCash;

  const updated = await prisma.shift.update({
    where: { id: shiftId },
    data: {
      status: "CLOSED",
      expectedCash,
      closeAmount,
      cashVariance,
      notes: notes?.trim() || null,
      closedAt: new Date(),
    },
    include: { user: true },
  });

  return {
    id: updated.id,
    userId: updated.userId,
    cashierName: updated.user.name,
    status: updated.status,
    openAmount: updated.openAmount,
    expectedCash: updated.expectedCash,
    closeAmount: updated.closeAmount,
    cashVariance: updated.cashVariance,
    notes: updated.notes,
    createdAt: updated.createdAt.toISOString(),
    closedAt: updated.closedAt?.toISOString() ?? null,
    totalCashPayments,
    totalNonCashPayments,
    totalTransactions: shift.payments.length,
  };
}

export async function processSessionPayment(input: {
  sessionId: string;
  method: PaymentMethod;
  amountPaid: number;
  referenceNumber?: string;
}): Promise<ReceiptData> {
  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    const session = store.sessions.find((s) => s.id === input.sessionId);
    if (!session || session.status !== "OPEN") {
      throw new Error("Tagihan meja tidak ditemukan atau sudah dibayar.");
    }

    const activeShift = store.shifts.find((s) => s.status === "OPEN");
    if (!activeShift) {
      throw new Error(
        "Shift kasir belum dibuka. Silakan buka shift dan input modal awal laci terlebih dahulu."
      );
    }

    recalculateSessionTotalsDemo(session);
    const amountDue = session.totalAmount;
    const paid = input.method === "CASH" ? input.amountPaid : amountDue;

    if (input.method === "CASH" && paid < amountDue) {
      throw new Error("Nominal uang tunai kurang dari total tagihan.");
    }

    const changeAmount =
      input.method === "CASH" ? Math.max(0, paid - amountDue) : 0;
    const paidAt = new Date().toISOString();

    session.status = "PAID";
    session.closedAt = paidAt;
    session.orders.forEach((o) => {
      if (o.status !== "CANCELLED") o.status = "SERVED";
    });

    if (input.method === "CASH") {
      activeShift.totalCashPayments += amountDue;
    } else {
      activeShift.totalNonCashPayments += amountDue;
    }
    activeShift.totalTransactions += 1;

    const table = store.tables.find((t) => t.id === session.tableId);
    const allItems = session.orders
      .filter((o) => o.status !== "CANCELLED")
      .flatMap((o) => o.items.filter((i) => i.status === "ACTIVE"));

    store.payments.unshift({
      id: `pay-${Date.now()}`,
      sessionId: session.id,
      sessionCode: session.sessionCode,
      tableNumber: table?.tableNumber ?? "00",
      tableName: table?.name ?? "Meja",
      shiftId: activeShift.id,
      cashierName: activeShift.cashierName,
      method: input.method,
      amountDue,
      amountPaid: paid,
      changeAmount,
      referenceNumber: input.referenceNumber || null,
      paidAt,
      items: allItems.map((i) => ({
        productId: i.productId,
        name: i.productName,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        subtotal: i.subtotal,
        notes: i.notes,
      })),
    });

    return {
      ...RESTAURANT_INFO,
      sessionCode: session.sessionCode,
      tableNumber: table?.tableNumber ?? "00",
      tableName: table?.name ?? "Meja",
      cashierName: activeShift.cashierName,
      paidAt,
      paymentMethod: input.method,
      referenceNumber: input.referenceNumber || null,
      items: allItems.map((i) => ({
        name: i.productName,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        subtotal: i.subtotal,
        notes: i.notes,
      })),
      totalAmount: amountDue,
      amountPaid: paid,
      changeAmount,
    };
  }

  return prisma.$transaction(async (tx) => {
    const session = await tx.tableSession.findUnique({
      where: { id: input.sessionId },
      include: {
        table: true,
        orders: {
          where: { status: { not: "CANCELLED" } },
          include: {
            items: { where: { status: "ACTIVE" } },
          },
        },
      },
    });

    if (!session || session.status !== "OPEN") {
      throw new Error("Tagihan meja tidak ditemukan atau sudah lunas.");
    }

    const shift = await tx.shift.findFirst({
      where: { status: "OPEN" },
      include: { user: true },
    });

    if (!shift) {
      throw new Error(
        "Shift kasir belum dibuka. Silakan buka shift dan input modal awal laci terlebih dahulu."
      );
    }

    const activeItems = session.orders.flatMap((o) => o.items);
    const amountDue = activeItems.reduce((sum, i) => sum + i.subtotal, 0);
    const amountPaid = input.method === "CASH" ? input.amountPaid : amountDue;

    if (input.method === "CASH" && amountPaid < amountDue) {
      throw new Error("Nominal tunai kurang dari total tagihan.");
    }

    const changeAmount =
      input.method === "CASH" ? Math.max(0, amountPaid - amountDue) : 0;

    const payment = await tx.payment.create({
      data: {
        sessionId: session.id,
        shiftId: shift.id,
        cashierId: shift.userId,
        method: input.method,
        amountDue,
        amountPaid,
        changeAmount,
        referenceNumber: input.referenceNumber?.trim() || null,
        status: "PAID",
      },
    });

    await tx.order.updateMany({
      where: { sessionId: session.id, status: { in: ["PENDING", "PROCESSING"] } },
      data: { status: "SERVED" },
    });

    await tx.tableSession.update({
      where: { id: session.id },
      data: {
        status: "PAID",
        totalAmount: amountDue,
        closedAt: new Date(),
      },
    });

    await tx.table.update({
      where: { id: session.tableId },
      data: { status: "AVAILABLE" },
    });

    return {
      ...RESTAURANT_INFO,
      sessionCode: session.sessionCode,
      tableNumber: session.table.tableNumber,
      tableName: session.table.name,
      cashierName: shift.user.name,
      paidAt: payment.paidAt.toISOString(),
      paymentMethod: payment.method,
      referenceNumber: payment.referenceNumber,
      items: activeItems.map((i) => ({
        name: i.productName,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        subtotal: i.subtotal,
        notes: i.notes,
      })),
      totalAmount: amountDue,
      amountPaid,
      changeAmount,
    };
  });
}

// =========================================================
// ADMIN: MANAJEMEN MEJA & QR CODE
// =========================================================

export async function createAdminTable(input: {
  tableNumber: string;
  name?: string;
  capacity?: number;
}): Promise<TableOverviewDTO> {
  const normalized = normalizeTableNumber(input.tableNumber);
  const name = input.name?.trim() || `Meja ${normalized}`;
  const capacity = Math.max(1, Number(input.capacity ?? 4));
  const token = generateTableToken(normalized);

  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    if (store.tables.some((t) => t.tableNumber === normalized)) {
      throw new Error(`Meja nomor ${normalized} sudah terdaftar.`);
    }
    const created = {
      id: `tbl-${Date.now()}`,
      tableNumber: normalized,
      name,
      tableToken: token,
      capacity,
      isActive: true,
    };
    store.tables.push(created);
    store.tables.sort((a, b) => a.tableNumber.localeCompare(b.tableNumber));
    return {
      ...created,
      visualStatus: "EMPTY",
      activeSession: null,
      pendingOrdersCount: 0,
    };
  }

  const existing = await prisma.table.findUnique({
    where: { tableNumber: normalized },
  });
  if (existing) {
    throw new Error(`Meja nomor ${normalized} sudah terdaftar.`);
  }

  const created = await prisma.table.create({
    data: {
      tableNumber: normalized,
      name,
      tableToken: token,
      capacity,
    },
  });

  return {
    id: created.id,
    tableNumber: created.tableNumber,
    name: created.name,
    tableToken: created.tableToken,
    capacity: created.capacity,
    isActive: created.isActive,
    visualStatus: "EMPTY",
    activeSession: null,
    pendingOrdersCount: 0,
  };
}

export async function updateAdminTable(
  id: string,
  input: {
    name?: string;
    capacity?: number;
    isActive?: boolean;
    regenerateToken?: boolean;
  }
) {
  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    const table = store.tables.find((t) => t.id === id);
    if (!table) throw new Error("Meja tidak ditemukan.");
    if (input.name !== undefined) table.name = input.name.trim() || table.name;
    if (input.capacity !== undefined) table.capacity = Math.max(1, input.capacity);
    if (input.isActive !== undefined) table.isActive = input.isActive;
    if (input.regenerateToken) {
      table.tableToken = generateTableToken(table.tableNumber);
    }
    return table;
  }

  const existing = await prisma.table.findUnique({ where: { id } });
  if (!existing) throw new Error("Meja tidak ditemukan.");

  return prisma.table.update({
    where: { id },
    data: {
      name: input.name !== undefined ? input.name.trim() : undefined,
      capacity: input.capacity !== undefined ? Math.max(1, input.capacity) : undefined,
      isActive: input.isActive,
      tableToken: input.regenerateToken
        ? generateTableToken(existing.tableNumber)
        : undefined,
    },
  });
}

export async function deleteAdminTable(id: string) {
  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    const active = store.sessions.some((s) => s.tableId === id && s.status === "OPEN");
    if (active) {
      throw new Error("Meja sedang memiliki Open Bill aktif.");
    }
    store.tables = store.tables.filter((t) => t.id !== id);
    return { deleted: true };
  }

  const activeSession = await prisma.tableSession.findFirst({
    where: { tableId: id, status: "OPEN" },
  });
  if (activeSession) {
    throw new Error("Meja sedang memiliki Open Bill aktif.");
  }
  await prisma.table.delete({ where: { id } });
  return { deleted: true };
}

// =========================================================
// ADMIN: MANAJEMEN KATEGORI & MENU
// =========================================================

export async function createAdminCategory(input: {
  name: string;
  sortOrder?: number;
}): Promise<CategoryDTO> {
  const name = input.name.trim();
  if (!name) throw new Error("Nama kategori wajib diisi.");
  const slug = slugify(name);

  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    if (store.categories.some((c) => c.slug === slug)) {
      throw new Error("Kategori sudah ada.");
    }
    const created: CategoryDTO = {
      id: `cat-${Date.now()}`,
      name,
      slug,
      sortOrder: input.sortOrder ?? store.categories.length + 1,
      isActive: true,
      productCount: 0,
    };
    store.categories.push(created);
    return created;
  }

  const created = await prisma.category.create({
    data: {
      name,
      slug: `${slug}-${Date.now().toString().slice(-3)}`,
      sortOrder: input.sortOrder ?? 99,
    },
  });

  return {
    id: created.id,
    name: created.name,
    slug: created.slug,
    sortOrder: created.sortOrder,
    isActive: created.isActive,
    productCount: 0,
  };
}

export async function deleteAdminCategory(id: string) {
  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    if (store.products.some((p) => p.categoryId === id)) {
      throw new Error("Kategori masih memiliki menu. Pindahkan atau hapus menu terlebih dahulu.");
    }
    store.categories = store.categories.filter((c) => c.id !== id);
    return { deleted: true };
  }

  const count = await prisma.product.count({ where: { categoryId: id } });
  if (count > 0) {
    throw new Error("Kategori masih memiliki menu. Pindahkan atau hapus menu terlebih dahulu.");
  }
  await prisma.category.delete({ where: { id } });
  return { deleted: true };
}

export async function createAdminProduct(input: {
  categoryId: string;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string | null;
  notePresets?: string[];
  isAvailable?: boolean;
}): Promise<ProductDTO> {
  if (!input.name.trim()) throw new Error("Nama menu wajib diisi.");
  if (input.price < 0) throw new Error("Harga tidak valid.");

  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    const cat = store.categories.find((c) => c.id === input.categoryId);
    if (!cat) throw new Error("Kategori tidak ditemukan.");

    const created: ProductDTO = {
      id: `prod-${Date.now()}`,
      categoryId: input.categoryId,
      categoryName: cat.name,
      name: input.name.trim(),
      description: input.description?.trim() || null,
      price: Math.round(input.price),
      imageUrl: input.imageUrl ?? null,
      isAvailable: input.isAvailable ?? true,
      notePresets: input.notePresets ?? [],
      sortOrder: store.products.length + 1,
    };
    store.products.push(created);
    return created;
  }

  const created = await prisma.product.create({
    data: {
      categoryId: input.categoryId,
      name: input.name.trim(),
      description: input.description?.trim() || null,
      price: Math.round(input.price),
      imageUrl: input.imageUrl ?? null,
      notePresets: input.notePresets ?? [],
      isAvailable: input.isAvailable ?? true,
    },
    include: { category: true },
  });

  return {
    id: created.id,
    categoryId: created.categoryId,
    categoryName: created.category.name,
    name: created.name,
    description: created.description,
    price: created.price,
    imageUrl: created.imageUrl,
    isAvailable: created.isAvailable,
    notePresets: created.notePresets,
    sortOrder: created.sortOrder,
  };
}

export async function updateAdminProduct(
  id: string,
  input: {
    categoryId?: string;
    name?: string;
    description?: string | null;
    price?: number;
    imageUrl?: string | null;
    notePresets?: string[];
    isAvailable?: boolean;
  }
) {
  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    const prod = store.products.find((p) => p.id === id);
    if (!prod) throw new Error("Menu tidak ditemukan.");
    if (input.categoryId !== undefined) {
      const cat = store.categories.find((c) => c.id === input.categoryId);
      if (cat) {
        prod.categoryId = cat.id;
        prod.categoryName = cat.name;
      }
    }
    if (input.name !== undefined) prod.name = input.name.trim();
    if (input.description !== undefined) prod.description = input.description;
    if (input.price !== undefined) prod.price = Math.round(input.price);
    if (input.imageUrl !== undefined) prod.imageUrl = input.imageUrl;
    if (input.notePresets !== undefined) prod.notePresets = input.notePresets;
    if (input.isAvailable !== undefined) prod.isAvailable = input.isAvailable;
    return prod;
  }

  const updated = await prisma.product.update({
    where: { id },
    data: {
      categoryId: input.categoryId,
      name: input.name !== undefined ? input.name.trim() : undefined,
      description: input.description,
      price: input.price !== undefined ? Math.round(input.price) : undefined,
      imageUrl: input.imageUrl,
      notePresets: input.notePresets,
      isAvailable: input.isAvailable,
    },
    include: { category: true },
  });

  return {
    id: updated.id,
    categoryId: updated.categoryId,
    categoryName: updated.category.name,
    name: updated.name,
    description: updated.description,
    price: updated.price,
    imageUrl: updated.imageUrl,
    isAvailable: updated.isAvailable,
    notePresets: updated.notePresets,
    sortOrder: updated.sortOrder,
  };
}

export async function deleteAdminProduct(id: string) {
  if (!hasDatabaseUrl) {
    const store = getDemoStore();
    store.products = store.products.filter((p) => p.id !== id);
    return { deleted: true };
  }

  await prisma.product.delete({ where: { id } });
  return { deleted: true };
}

export async function toggleProductAvailability(
  productId: string,
  isAvailable: boolean
) {
  return updateAdminProduct(productId, { isAvailable });
}

// =========================================================
// ADMIN: LAPORAN & ANALYTICS
// =========================================================

function getWibHour(dateInput: Date | string): number {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const hourStr = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    hour12: false,
  }).format(d);
  const parsed = Number(hourStr);
  return Number.isNaN(parsed) ? d.getHours() : parsed % 24;
}

function buildPeakHourBuckets(
  entries: Array<{ paidAt: Date | string; amountDue: number }>
): PeakHourBucketDTO[] {
  const buckets: PeakHourBucketDTO[] = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, "0")}:00`,
    transactionCount: 0,
    totalRevenue: 0,
  }));

  for (const entry of entries) {
    const h = getWibHour(entry.paidAt);
    const bucket = buckets[h];
    if (bucket) {
      bucket.transactionCount += 1;
      bucket.totalRevenue += entry.amountDue;
    }
  }

  return buckets;
}

export async function getAdminReports(filters?: {
  startDate?: string;
  endDate?: string;
  method?: string;
}): Promise<AdminReportsDTO> {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const filterStart = filters?.startDate
    ? new Date(`${filters.startDate}T00:00:00`)
    : null;
  const filterEnd = filters?.endDate
    ? new Date(`${filters.endDate}T23:59:59`)
    : null;

  if (!hasDatabaseUrl) {
    const store = getDemoStore();

    const todayPayments = store.payments.filter(
      (p) => new Date(p.paidAt) >= startOfToday
    );
    const monthPayments = store.payments.filter(
      (p) => new Date(p.paidAt) >= startOfMonth
    );

    const filteredPayments = store.payments.filter((p) => {
      const paidDate = new Date(p.paidAt);
      if (filterStart && paidDate < filterStart) return false;
      if (filterEnd && paidDate > filterEnd) return false;
      if (filters?.method && filters.method !== "ALL" && p.method !== filters.method) {
        return false;
      }
      return true;
    });

    const bestSellerMap = new Map<string, BestSellerItemDTO>();
    for (const pay of filteredPayments) {
      for (const item of pay.items) {
        const existing = bestSellerMap.get(item.productId) ?? {
          productId: item.productId,
          productName: item.name,
          quantitySold: 0,
          totalRevenue: 0,
        };
        existing.quantitySold += item.quantity;
        existing.totalRevenue += item.subtotal;
        bestSellerMap.set(item.productId, existing);
      }
    }

    const transactions: TransactionHistoryDTO[] = filteredPayments.map((p) => ({
      id: p.id,
      sessionCode: p.sessionCode,
      tableNumber: p.tableNumber,
      tableName: p.tableName,
      cashierName: p.cashierName,
      method: p.method,
      amountDue: p.amountDue,
      amountPaid: p.amountPaid,
      changeAmount: p.changeAmount,
      referenceNumber: p.referenceNumber,
      paidAt: p.paidAt,
      items: p.items.map((i) => ({
        name: i.name,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        subtotal: i.subtotal,
        notes: i.notes,
      })),
    }));

    const todayRevenue = todayPayments.reduce((s, p) => s + p.amountDue, 0);
    const monthRevenue = monthPayments.reduce((s, p) => s + p.amountDue, 0);
    const filteredRevenue = filteredPayments.reduce((s, p) => s + p.amountDue, 0);
    const demoQtyCount = filteredPayments.reduce(
      (s, p) => s + p.items.reduce((acc, i) => acc + i.quantity, 0),
      0
    );

    const profitLoss: ProfitLossSummaryDTO = {
      grossRevenue: filteredRevenue,
      totalHpp: 0,
      totalWasteLoss: 0,
      grossProfit: filteredRevenue,
      netProfit: filteredRevenue,
      grossMarginPercent: filteredRevenue > 0 ? 100 : 0,
      netMarginPercent: filteredRevenue > 0 ? 100 : 0,
      itemsWithRecipeCount: 0,
      itemsTotalCount: demoQtyCount,
    };

    return {
      todayRevenue,
      todayTransactions: todayPayments.length,
      monthRevenue,
      monthTransactions: monthPayments.length,
      averageOrderValue:
        filteredPayments.length > 0
          ? Math.round(filteredRevenue / filteredPayments.length)
          : 0,
      profitLoss,
      peakHours: buildPeakHourBuckets(filteredPayments),
      transactions,
      bestSellers: Array.from(bestSellerMap.values()).sort(
        (a, b) => b.quantitySold - a.quantitySold
      ),
      shifts: store.shifts,
    };
  }

  const [todayAgg, monthAgg, payments, shifts, recipeItems, wasteMovements] =
    await Promise.all([
      prisma.payment.aggregate({
        where: { status: "PAID", paidAt: { gte: startOfToday } },
        _sum: { amountDue: true },
        _count: true,
      }),
      prisma.payment.aggregate({
        where: { status: "PAID", paidAt: { gte: startOfMonth } },
        _sum: { amountDue: true },
        _count: true,
      }),
      prisma.payment.findMany({
        where: {
          status: "PAID",
          paidAt: {
            gte: filterStart ?? undefined,
            lte: filterEnd ?? undefined,
          },
          method:
            filters?.method && filters.method !== "ALL"
              ? (filters.method as PaymentMethod)
              : undefined,
        },
        orderBy: { paidAt: "desc" },
        take: 200,
        include: {
          cashier: true,
          session: {
            include: {
              table: true,
              orders: {
                where: { status: { not: "CANCELLED" } },
                include: { items: { where: { status: "ACTIVE" } } },
              },
            },
          },
        },
      }),
      prisma.shift.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
        include: {
          user: true,
          payments: { where: { status: "PAID" } },
        },
      }),
      prisma.recipeItem.findMany({
        include: { ingredient: { select: { costPerUnit: true } } },
      }),
      prisma.stockMovement.findMany({
        where: {
          type: "WASTE",
          createdAt: {
            gte: filterStart ?? undefined,
            lte: filterEnd ?? undefined,
          },
        },
        include: { ingredient: { select: { costPerUnit: true } } },
      }),
    ]);

  // Hitung HPP per produk berdasarkan resep aktif
  const productHppMap = new Map<string, number>();
  for (const r of recipeItems) {
    const cost = r.quantity * r.ingredient.costPerUnit;
    productHppMap.set(
      r.productId,
      (productHppMap.get(r.productId) ?? 0) + cost
    );
  }

  let totalHpp = 0;
  let itemsWithRecipeCount = 0;
  let itemsTotalCount = 0;

  const bestSellerMap = new Map<string, BestSellerItemDTO>();
  const transactions: TransactionHistoryDTO[] = payments.map((p) => {
    const items = p.session.orders.flatMap((o) =>
      o.items.map((i) => {
        const current = bestSellerMap.get(i.productId) ?? {
          productId: i.productId,
          productName: i.productName,
          quantitySold: 0,
          totalRevenue: 0,
        };
        current.quantitySold += i.quantity;
        current.totalRevenue += i.subtotal;
        bestSellerMap.set(i.productId, current);

        itemsTotalCount += i.quantity;
        const unitHpp = productHppMap.get(i.productId);
        if (unitHpp !== undefined) {
          totalHpp += unitHpp * i.quantity;
          itemsWithRecipeCount += i.quantity;
        }

        return {
          name: i.productName,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          subtotal: i.subtotal,
          notes: i.notes,
        };
      })
    );

    return {
      id: p.id,
      sessionCode: p.session.sessionCode,
      tableNumber: p.session.table.tableNumber,
      tableName: p.session.table.name,
      cashierName: p.cashier.name,
      method: p.method,
      amountDue: p.amountDue,
      amountPaid: p.amountPaid,
      changeAmount: p.changeAmount,
      referenceNumber: p.referenceNumber,
      paidAt: p.paidAt.toISOString(),
      items,
    };
  });

  const filteredSum = payments.reduce((s, p) => s + p.amountDue, 0);
  const roundedHpp = Math.round(totalHpp);
  const totalWasteLoss = Math.round(
    wasteMovements.reduce(
      (sum, m) => sum + Math.abs(m.quantityChange) * m.ingredient.costPerUnit,
      0
    )
  );
  const grossProfit = filteredSum - roundedHpp;
  const netProfit = grossProfit - totalWasteLoss;

  const profitLoss: ProfitLossSummaryDTO = {
    grossRevenue: filteredSum,
    totalHpp: roundedHpp,
    totalWasteLoss,
    grossProfit,
    netProfit,
    grossMarginPercent:
      filteredSum > 0
        ? Math.round((grossProfit / filteredSum) * 1000) / 10
        : 0,
    netMarginPercent:
      filteredSum > 0 ? Math.round((netProfit / filteredSum) * 1000) / 10 : 0,
    itemsWithRecipeCount,
    itemsTotalCount,
  };

  return {
    todayRevenue: todayAgg._sum.amountDue ?? 0,
    todayTransactions: todayAgg._count,
    monthRevenue: monthAgg._sum.amountDue ?? 0,
    monthTransactions: monthAgg._count,
    averageOrderValue:
      payments.length > 0 ? Math.round(filteredSum / payments.length) : 0,
    profitLoss,
    peakHours: buildPeakHourBuckets(payments),
    transactions,
    bestSellers: Array.from(bestSellerMap.values()).sort(
      (a, b) => b.quantitySold - a.quantitySold
    ),
    shifts: shifts.map((s) => ({
      id: s.id,
      userId: s.userId,
      cashierName: s.user.name,
      status: s.status,
      openAmount: s.openAmount,
      expectedCash: s.expectedCash,
      closeAmount: s.closeAmount,
      cashVariance: s.cashVariance,
      notes: s.notes,
      createdAt: s.createdAt.toISOString(),
      closedAt: s.closedAt?.toISOString() ?? null,
      totalCashPayments: s.payments
        .filter((p) => p.method === "CASH")
        .reduce((acc, p) => acc + p.amountDue, 0),
      totalNonCashPayments: s.payments
        .filter((p) => p.method !== "CASH")
        .reduce((acc, p) => acc + p.amountDue, 0),
      totalTransactions: s.payments.length,
    })),
  };
}
