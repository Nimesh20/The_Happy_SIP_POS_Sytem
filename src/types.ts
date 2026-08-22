export type PaymentMethod = "CASH" | "UPI";
export type Role = "staff" | "admin";
export type Screen =
  | "pos"
  | "dashboard"
  | "stock"
  | "orders"
  | "expenses"
  | "menu"
  | "settings";
export type AdminTab = "products" | "categories" | "combos";
export type ProductType = "single" | "momo";
export type PortionId = "full" | "half";

export interface Category {
  id: string;
  name: string;
  sortOrder: number;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  halfPrice: number;
  categoryId: string;
  icon: string;
  imageUrl: string;
  active: boolean;
  soldOut: boolean;
  sortOrder: number;
  trackStock: boolean;
  productType: ProductType;
}

export interface ComboItem {
  productId: string;
  qty: number;
}

export interface QuickOrder {
  id: string;
  name: string;
  items: ComboItem[];
  comboPrice: number | null;
  sortOrder: number;
  enabled: boolean;
}

export interface CartLine {
  productId: string;
  portionId: string;
  qty: number;
}

export interface OrderLine {
  productId: string;
  name: string;
  price: number;
  qty: number;
  icon: string;
  portionId: string;
  portionName: string;
  inventoryUnits: number;
}

export interface Order {
  id: string;
  orderNumber: number;
  dateKey: string;
  createdAt: number;
  payment: PaymentMethod;
  items: OrderLine[];
  itemCount: number;
  total: number;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  sortOrder: number;
}

export interface Expense {
  id: string;
  name: string;
  categoryId: string;
  amount: number;
  note: string;
  dateKey: string;
  createdAt: number;
}

export interface StockLine {
  productId: string;
  variantId: string;
  opening: number;
  added: number;
}

export interface DailyStockBook {
  dateKey: string;
  lines: StockLine[];
}

export interface Settings {
  adminPin: string;
  staffPin: string;
}

export interface EodReport {
  dateKey: string;
  orderCount: number;
  itemCount: number;
  totalSales: number;
  cashSales: number;
  upiSales: number;
  averageOrderValue: number;
  totalExpenses: number;
  dailyNet: number;
  expenses: Array<{
    id: string;
    name: string;
    categoryName: string;
    amount: number;
  }>;
  productSales: Array<{
    productId: string;
    name: string;
    qty: number;
    revenue: number;
    inventoryConsumed: number;
    fullQty: number;
    halfQty: number;
    singleQty: number;
  }>;
  categorySales: Array<{
    categoryId: string;
    name: string;
    revenue: number;
  }>;
  topProducts: Array<{ name: string; qty: number; revenue: number }>;
  stockRemaining: Array<{
    productId: string;
    name: string;
    prepared: number;
    sold: number;
    remaining: number;
    soldFull: number;
    soldHalf: number;
    soldSingle: number;
    productType: ProductType;
  }>;
}

export interface ClosedDay {
  dateKey: string;
  closedAt: number;
  snapshot: EodReport;
}

export interface PosState {
  categories: Category[];
  products: Product[];
  quickOrders: QuickOrder[];
  cart: CartLine[];
  orders: Order[];
  closedDays: ClosedDay[];
  shopName: string;
  expenses: Expense[];
  expenseCategories: ExpenseCategory[];
  stockBooks: DailyStockBook[];
  settings: Settings;
}

export const PAYMENT_METHODS: PaymentMethod[] = ["CASH", "UPI"];
export const STAFF_SCREENS: Screen[] = ["pos", "stock", "orders", "dashboard"];
export const ADMIN_SCREENS: Screen[] = [
  "pos",
  "stock",
  "dashboard",
  "orders",
  "expenses",
  "menu",
  "settings",
];
