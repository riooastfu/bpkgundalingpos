export type StaffRole = "ADMIN" | "CASHIER" | "KITCHEN";

export type TableVisualStatus = "EMPTY" | "OPEN_BILL" | "NEW_ORDER" | "DISABLED";

export type OrderStatus = "PENDING" | "PROCESSING" | "SERVED" | "CANCELLED";

export type OrderSource = "QR_CUSTOMER" | "CASHIER_MANUAL";

export type PaymentMethod = "CASH" | "QRIS" | "DEBIT_EDC" | "TRANSFER";

export type ShiftStatus = "OPEN" | "CLOSED";

export interface AuthUserDTO {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "CASHIER";
}

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  isActive?: boolean;
  productCount?: number;
}

export interface ProductDTO {
  id: string;
  categoryId: string;
  categoryName?: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  isAvailable: boolean;
  notePresets: string[];
  sortOrder: number;
  category?: CategoryDTO;
}

export interface OrderItemDTO {
  id: string;
  orderId: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  notes: string | null;
  status: "ACTIVE" | "CANCELLED";
}

export interface OrderDTO {
  id: string;
  orderNumber: string;
  sessionId: string;
  tableId: string;
  source: OrderSource;
  status: OrderStatus;
  subtotal: number;
  notes: string | null;
  createdAt: string;
  items: OrderItemDTO[];
}

export interface TableSessionDTO {
  id: string;
  sessionCode: string;
  sessionToken: string | null;
  tableId: string;
  status: "OPEN" | "PAID" | "CANCELLED";
  totalAmount: number;
  openedAt: string;
  closedAt: string | null;
  orders: OrderDTO[];
}

export interface TableOverviewDTO {
  id: string;
  tableNumber: string;
  name: string;
  tableToken: string;
  capacity: number;
  isActive: boolean;
  visualStatus: TableVisualStatus;
  activeSession: TableSessionDTO | null;
  pendingOrdersCount: number;
}

export interface ShiftDTO {
  id: string;
  userId: string;
  cashierName: string;
  status: ShiftStatus;
  openAmount: number;
  expectedCash: number | null;
  closeAmount: number | null;
  cashVariance: number | null;
  notes: string | null;
  createdAt: string;
  closedAt: string | null;
  totalCashPayments: number;
  totalNonCashPayments: number;
  totalTransactions: number;
}

export interface ReceiptData {
  restaurantName: string;
  restaurantAddress: string;
  restaurantPhone: string;
  sessionCode: string;
  tableNumber: string;
  tableName: string;
  cashierName: string;
  paidAt: string;
  paymentMethod: PaymentMethod;
  referenceNumber?: string | null;
  items: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
    notes?: string | null;
  }>;
  totalAmount: number;
  amountPaid: number;
  changeAmount: number;
}

export interface TransactionHistoryDTO {
  id: string;
  sessionCode: string;
  tableNumber: string;
  tableName: string;
  cashierName: string;
  method: PaymentMethod;
  amountDue: number;
  amountPaid: number;
  changeAmount: number;
  referenceNumber: string | null;
  paidAt: string;
  items: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
    notes: string | null;
  }>;
}

export interface BestSellerItemDTO {
  productId: string;
  productName: string;
  quantitySold: number;
  totalRevenue: number;
}

export interface ProfitLossSummaryDTO {
  grossRevenue: number;
  totalHpp: number;
  totalWasteLoss: number;
  grossProfit: number;
  netProfit: number;
  grossMarginPercent: number;
  netMarginPercent: number;
  itemsWithRecipeCount: number;
  itemsTotalCount: number;
}

export interface PeakHourBucketDTO {
  hour: number;
  label: string;
  transactionCount: number;
  totalRevenue: number;
}

export interface AdminReportsDTO {
  todayRevenue: number;
  todayTransactions: number;
  monthRevenue: number;
  monthTransactions: number;
  averageOrderValue: number;
  profitLoss: ProfitLossSummaryDTO;
  peakHours: PeakHourBucketDTO[];
  transactions: TransactionHistoryDTO[];
  bestSellers: BestSellerItemDTO[];
  shifts: ShiftDTO[];
}

export type StockMovementType = "IN" | "OUT_ORDER" | "ADJUSTMENT" | "WASTE";

export interface IngredientDTO {
  id: string;
  name: string;
  unit: string;
  currentStock: number;
  minStock: number;
  costPerUnit: number;
  isActive: boolean;
  recipeCount?: number;
}

export interface RecipeItemDTO {
  id: string;
  productId: string;
  ingredientId: string;
  ingredientName: string;
  ingredientUnit: string;
  ingredientCostPerUnit: number;
  quantity: number;
}

export interface ProductWithRecipeDTO {
  id: string;
  name: string;
  categoryName: string;
  price: number;
  isAvailable: boolean;
  recipeItems: RecipeItemDTO[];
  estimatedHpp: number;
}

export interface StockMovementDTO {
  id: string;
  ingredientId: string;
  ingredientName: string;
  ingredientUnit: string;
  type: StockMovementType;
  quantityChange: number;
  stockBefore: number;
  stockAfter: number;
  referenceId: string | null;
  notes: string | null;
  createdAt: string;
}

export interface LowStockAlertItemDTO {
  id: string;
  name: string;
  unit: string;
  currentStock: number;
  minStock: number;
  status: "OUT" | "LOW";
}

export interface LowStockSummaryDTO {
  outOfStockCount: number;
  lowStockCount: number;
  totalAlerts: number;
  items: LowStockAlertItemDTO[];
}

export interface WasteLogDTO {
  id: string;
  ingredientId: string;
  ingredientName: string;
  ingredientUnit: string;
  quantityWasted: number;
  estimatedLoss: number;
  notes: string | null;
  createdAt: string;
}
