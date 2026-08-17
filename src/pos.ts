import { newId, todayKey } from "./format";
import { seedCategories, seedProducts, seedQuickOrders } from "./seed";
import type {
  CartLine,
  Category,
  ClosedDay,
  EodReport,
  Order,
  OrderLine,
  PaymentMethod,
  PosState,
  Product,
  QuickOrder,
} from "./types";
import { PAYMENT_METHODS } from "./types";

export const STORAGE_KEY = "happy-sip-pos-v1";

export function emptyState(): PosState {
  return {
    shopName: "Happy Sip",
    categories: seedCategories(),
    products: seedProducts(),
    quickOrders: seedQuickOrders(),
    cart: [],
    orders: [],
    closedDays: [],
  };
}

export function loadState(): PosState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as Partial<PosState>;
    const base = emptyState();
    return {
      ...base,
      ...parsed,
      shopName: parsed.shopName || base.shopName,
      categories: parsed.categories?.length ? parsed.categories : base.categories,
      products: parsed.products?.length ? parsed.products : base.products,
      quickOrders: parsed.quickOrders ?? base.quickOrders,
      cart: parsed.cart ?? [],
      orders: parsed.orders ?? [],
      closedDays: parsed.closedDays ?? [],
    };
  } catch {
    return emptyState();
  }
}

export function saveState(state: PosState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function visibleProducts(
  state: PosState,
  categoryId: string,
  query: string,
): Product[] {
  const q = query.trim().toLowerCase();
  return state.products
    .filter((p) => p.active)
    .filter((p) => categoryId === "all" || p.categoryId === categoryId)
    .filter((p) => !q || p.name.toLowerCase().includes(q))
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export function sortedCategories(state: PosState): Category[] {
  return state.categories.slice().sort((a, b) => a.sortOrder - b.sortOrder);
}

export function enabledQuickOrders(state: PosState): QuickOrder[] {
  return state.quickOrders
    .filter((q) => q.enabled)
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function cartQty(state: PosState, productId: string): number {
  return state.cart.find((l) => l.productId === productId)?.qty ?? 0;
}

export function cartLines(state: PosState): Array<CartLine & Product> {
  return state.cart
    .map((line) => {
      const product = state.products.find((p) => p.id === line.productId);
      if (!product) return null;
      return { ...line, ...product };
    })
    .filter((row): row is CartLine & Product => row !== null);
}

export function cartTotals(state: PosState): { itemCount: number; total: number } {
  const lines = cartLines(state);
  return {
    itemCount: lines.reduce((sum, line) => sum + line.qty, 0),
    total: lines.reduce((sum, line) => sum + line.qty * line.price, 0),
  };
}

export function comboPrice(state: PosState, combo: QuickOrder): number {
  if (combo.comboPrice != null) return combo.comboPrice;
  return combo.items.reduce((sum, item) => {
    const product = state.products.find((p) => p.id === item.productId);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);
}

export function comboAvailable(state: PosState, combo: QuickOrder): boolean {
  return combo.items.every((item) => {
    const product = state.products.find((p) => p.id === item.productId);
    return product && product.active && !product.soldOut;
  });
}

export function addProductToCart(state: PosState, productId: string): PosState {
  const product = state.products.find((p) => p.id === productId);
  if (!product || !product.active || product.soldOut) return state;
  const existing = state.cart.find((l) => l.productId === productId);
  const cart = existing
    ? state.cart.map((l) =>
        l.productId === productId ? { ...l, qty: l.qty + 1 } : l,
      )
    : [...state.cart, { productId, qty: 1 }];
  return { ...state, cart };
}

export function addComboToCart(state: PosState, comboId: string): PosState {
  const combo = state.quickOrders.find((q) => q.id === comboId);
  if (!combo || !combo.enabled || !comboAvailable(state, combo)) return state;
  let next = state;
  for (const item of combo.items) {
    for (let i = 0; i < item.qty; i += 1) {
      next = addProductToCart(next, item.productId);
    }
  }
  return next;
}

export function setCartQty(
  state: PosState,
  productId: string,
  qty: number,
): PosState {
  const nextQty = Math.max(0, Math.floor(qty));
  const cart =
    nextQty === 0
      ? state.cart.filter((l) => l.productId !== productId)
      : state.cart.map((l) =>
          l.productId === productId ? { ...l, qty: nextQty } : l,
        );
  return { ...state, cart };
}

export function removeFromCart(state: PosState, productId: string): PosState {
  return { ...state, cart: state.cart.filter((l) => l.productId !== productId) };
}

export function clearCart(state: PosState): PosState {
  return { ...state, cart: [] };
}

export function nextOrderNumber(state: PosState, dateKey: string): number {
  const todays = state.orders.filter((o) => o.dateKey === dateKey);
  const max = todays.reduce((n, o) => Math.max(n, o.orderNumber), 0);
  return max + 1;
}

export function completeOrder(
  state: PosState,
  payment: PaymentMethod,
  now = Date.now(),
): { state: PosState; order: Order } | { state: PosState; order: null } {
  if (!PAYMENT_METHODS.includes(payment)) {
    return { state, order: null };
  }
  const lines = cartLines(state);
  if (lines.length === 0) return { state, order: null };

  const date = todayKey(now);
  const items: OrderLine[] = lines.map((line) => ({
    productId: line.productId,
    name: line.name,
    price: line.price,
    qty: line.qty,
    icon: line.icon,
  }));
  const itemCount = items.reduce((sum, line) => sum + line.qty, 0);
  const total = items.reduce((sum, line) => sum + line.qty * line.price, 0);
  const order: Order = {
    id: newId(),
    orderNumber: nextOrderNumber(state, date),
    dateKey: date,
    createdAt: now,
    payment,
    items,
    itemCount,
    total,
  };
  return {
    state: {
      ...state,
      orders: [...state.orders, order],
      cart: [],
    },
    order,
  };
}

export function todaysOrders(state: PosState, now = Date.now()): Order[] {
  const date = todayKey(now);
  return state.orders.filter((o) => o.dateKey === date);
}

export function buildEod(state: PosState, now = Date.now()): EodReport {
  const dateKey = todayKey(now);
  const orders = todaysOrders(state, now);
  const orderCount = orders.length;
  const itemCount = orders.reduce((sum, o) => sum + o.itemCount, 0);
  const totalSales = orders.reduce((sum, o) => sum + o.total, 0);
  const cashSales = orders
    .filter((o) => o.payment === "CASH")
    .reduce((sum, o) => sum + o.total, 0);
  const upiSales = orders
    .filter((o) => o.payment === "UPI")
    .reduce((sum, o) => sum + o.total, 0);

  const productMap = new Map<
    string,
    { productId: string; name: string; qty: number; revenue: number }
  >();
  for (const order of orders) {
    for (const line of order.items) {
      const prev = productMap.get(line.productId) ?? {
        productId: line.productId,
        name: line.name,
        qty: 0,
        revenue: 0,
      };
      prev.qty += line.qty;
      prev.revenue += line.qty * line.price;
      productMap.set(line.productId, prev);
    }
  }
  const productSales = [...productMap.values()].sort((a, b) => b.qty - a.qty);

  const categoryMap = new Map<string, { categoryId: string; name: string; revenue: number }>();
  for (const row of productSales) {
    const product = state.products.find((p) => p.id === row.productId);
    const categoryId = product?.categoryId ?? "unknown";
    const category = state.categories.find((c) => c.id === categoryId);
    const prev = categoryMap.get(categoryId) ?? {
      categoryId,
      name: category?.name ?? "Other",
      revenue: 0,
    };
    prev.revenue += row.revenue;
    categoryMap.set(categoryId, prev);
  }

  return {
    dateKey,
    orderCount,
    itemCount,
    totalSales,
    cashSales,
    upiSales,
    averageOrderValue: orderCount === 0 ? 0 : Math.round(totalSales / orderCount),
    productSales,
    categorySales: [...categoryMap.values()].sort((a, b) => b.revenue - a.revenue),
    topProducts: productSales.slice(0, 8).map((p) => ({ name: p.name, qty: p.qty })),
  };
}

export function closeDay(
  state: PosState,
  now = Date.now(),
): { state: PosState; snapshot: EodReport } {
  const snapshot = buildEod(state, now);
  const closed: ClosedDay = {
    dateKey: snapshot.dateKey,
    closedAt: now,
    snapshot,
  };
  const closedDays = [
    ...state.closedDays.filter((d) => d.dateKey !== snapshot.dateKey),
    closed,
  ];
  return { state: { ...state, closedDays }, snapshot };
}

export function toggleSoldOut(state: PosState, productId: string): PosState {
  const products = state.products.map((p) =>
    p.id === productId ? { ...p, soldOut: !p.soldOut } : p,
  );
  const next = products.find((p) => p.id === productId);
  return {
    ...state,
    products,
    cart: next?.soldOut
      ? state.cart.filter((l) => l.productId !== productId)
      : state.cart,
  };
}

export function upsertProduct(state: PosState, product: Product): PosState {
  const exists = state.products.some((p) => p.id === product.id);
  const products = exists
    ? state.products.map((p) => (p.id === product.id ? product : p))
    : [...state.products, product];
  return { ...state, products };
}

export function deactivateProduct(state: PosState, productId: string): PosState {
  return {
    ...state,
    products: state.products.map((p) =>
      p.id === productId ? { ...p, active: false } : p,
    ),
    cart: state.cart.filter((l) => l.productId !== productId),
  };
}

export function upsertCategory(state: PosState, category: Category): PosState {
  const exists = state.categories.some((c) => c.id === category.id);
  const categories = exists
    ? state.categories.map((c) => (c.id === category.id ? category : c))
    : [...state.categories, category];
  return { ...state, categories };
}

export function deleteCategory(state: PosState, categoryId: string): PosState {
  const remaining = state.categories.filter((c) => c.id !== categoryId);
  if (remaining.length === 0) return state;
  const fallback = remaining.slice().sort((a, b) => a.sortOrder - b.sortOrder)[0];
  return {
    ...state,
    categories: remaining,
    products: state.products.map((p) =>
      p.categoryId === categoryId ? { ...p, categoryId: fallback.id } : p,
    ),
  };
}

export function upsertQuickOrder(state: PosState, combo: QuickOrder): PosState {
  const exists = state.quickOrders.some((q) => q.id === combo.id);
  const quickOrders = exists
    ? state.quickOrders.map((q) => (q.id === combo.id ? combo : q))
    : [...state.quickOrders, combo];
  return { ...state, quickOrders };
}

export function deleteQuickOrder(state: PosState, comboId: string): PosState {
  return {
    ...state,
    quickOrders: state.quickOrders.filter((q) => q.id !== comboId),
  };
}

export function moveSort<T extends { id: string; sortOrder: number }>(
  items: T[],
  id: string,
  direction: -1 | 1,
): T[] {
  const sorted = items.slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const index = sorted.findIndex((item) => item.id === id);
  const swapWith = index + direction;
  if (index < 0 || swapWith < 0 || swapWith >= sorted.length) return items;
  const a = sorted[index];
  const b = sorted[swapWith];
  return items.map((item) => {
    if (item.id === a.id) return { ...item, sortOrder: b.sortOrder };
    if (item.id === b.id) return { ...item, sortOrder: a.sortOrder };
    return item;
  });
}

export function createProductDraft(
  state: PosState,
  patch: Partial<Product> & Pick<Product, "name" | "price" | "categoryId">,
): Product {
  const maxSort = state.products.reduce((n, p) => Math.max(n, p.sortOrder), -1);
  return {
    id: newId(),
    icon: "🥤",
    imageUrl: "",
    active: true,
    soldOut: false,
    sortOrder: maxSort + 1,
    ...patch,
  };
}

export function createCategoryDraft(state: PosState, name: string): Category {
  const maxSort = state.categories.reduce((n, c) => Math.max(n, c.sortOrder), -1);
  return {
    id: newId(),
    name,
    sortOrder: maxSort + 1,
  };
}
