export type PaymentMethod = "CASH" | "UPI";
export type Screen = "pos" | "sales" | "admin" | "stock";
export type AdminTab = "products" | "categories" | "combos";

export interface Category {
  id: string;
  name: string;
  sortOrder: number;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  categoryId: string;
  icon: string;
  imageUrl: string;
  active: boolean;
  soldOut: boolean;
  sortOrder: number;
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
  qty: number;
}

export interface OrderLine {
  productId: string;
  name: string;
  price: number;
  qty: number;
  icon: string;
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

export interface EodReport {
  dateKey: string;
  orderCount: number;
  itemCount: number;
  totalSales: number;
  cashSales: number;
  upiSales: number;
  averageOrderValue: number;
  productSales: Array<{
    productId: string;
    name: string;
    qty: number;
    revenue: number;
  }>;
  categorySales: Array<{
    categoryId: string;
    name: string;
    revenue: number;
  }>;
  topProducts: Array<{ name: string; qty: number }>;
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
}

export const PAYMENT_METHODS: PaymentMethod[] = ["CASH", "UPI"];
