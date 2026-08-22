import { newId, formatFullEquivalent, roundHalfUnits, todayKey } from "./format";
import {
  seedCategories,
  seedExpenseCategories,
  seedProducts,
  seedQuickOrders,
} from "./seed";
import type {
  CartLine,
  Category,
  ClosedDay,
  DailyStockBook,
  EodReport,
  Expense,
  ExpenseCategory,
  Order,
  OrderLine,
  PaymentMethod,
  PosState,
  Product,
  ProductType,
  QuickOrder,
  Settings,
  StockLine,
} from "./types";
import { PAYMENT_METHODS } from "./types";

export const PORTION_FULL = "full";
export const PORTION_HALF = "half";

export const STORAGE_KEY = "happy-sip-pos-v1";

const DEFAULT_SETTINGS: Settings = {
  adminPin: "1234",
  staffPin: "",
};

export function emptyState(): PosState {
  return {
    shopName: "Happy Sip",
    categories: seedCategories(),
    products: seedProducts(),
    quickOrders: seedQuickOrders(),
    cart: [],
    orders: [],
    closedDays: [],
    expenses: [],
    expenseCategories: seedExpenseCategories(),
    stockBooks: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

function migrateProduct(raw: Partial<Product> & Pick<Product, "id" | "name">): Product {
  const seeded = seedProducts().find((p) => p.id === raw.id);
  const productType: ProductType =
    raw.productType === "momo" ||
    seeded?.productType === "momo" ||
    raw.categoryId === "momos"
      ? "momo"
      : "single";
  return {
    id: raw.id,
    name: raw.name,
    price: Number(raw.price) || seeded?.price || 0,
    halfPrice: Number(raw.halfPrice) || seeded?.halfPrice || 0,
    categoryId: raw.categoryId || seeded?.categoryId || "snacks",
    icon: raw.icon || seeded?.icon || "🥤",
    imageUrl: raw.imageUrl || "",
    active: raw.active !== false,
    soldOut: Boolean(raw.soldOut),
    sortOrder: Number(raw.sortOrder) || seeded?.sortOrder || 0,
    trackStock:
      raw.trackStock != null ? Boolean(raw.trackStock) : Boolean(seeded?.trackStock),
    productType,
  };
}

function migrateOrderLine(
  raw: Partial<OrderLine> & Pick<OrderLine, "productId" | "name" | "price" | "qty">,
): OrderLine {
  return {
    productId: raw.productId,
    name: raw.name,
    price: Number(raw.price) || 0,
    qty: Number(raw.qty) || 0,
    icon: raw.icon || "",
    portionId: raw.portionId ?? "",
    portionName: raw.portionName ?? "",
    inventoryUnits: raw.inventoryUnits ?? 1,
  };
}

function migrateCartLine(
  raw: Partial<CartLine> & Pick<CartLine, "productId" | "qty">,
  products: Product[],
): CartLine {
  const product = products.find((p) => p.id === raw.productId);
  const portionId = raw.portionId ?? (isMomoProduct(product) ? PORTION_FULL : "");
  return {
    productId: raw.productId,
    portionId,
    qty: Number(raw.qty) || 0,
  };
}

function collapseStockBooks(books: DailyStockBook[]): DailyStockBook[] {
  return books.map((book) => {
    const grouped = new Map<string, StockLine[]>();
    for (const line of book.lines) {
      const rows = grouped.get(line.productId) ?? [];
      rows.push(line);
      grouped.set(line.productId, rows);
    }
    const lines: StockLine[] = [];
    for (const [productId, rows] of grouped) {
      const preferred =
        rows.find((l) => l.variantId === "") ??
        rows.find((l) => /full/i.test(l.variantId)) ??
        rows.reduce((best, line) =>
          line.opening + line.added > best.opening + best.added ? line : best,
        );
      lines.push({
        productId,
        variantId: "",
        opening: preferred.opening,
        added: preferred.added,
      });
    }
    return { dateKey: book.dateKey, lines };
  });
}

export function isMomoProduct(product: Product | undefined): boolean {
  return product?.productType === "momo";
}

export function portionNameOf(portionId: string): string {
  if (portionId === PORTION_FULL) return "Full";
  if (portionId === PORTION_HALF) return "Half";
  return "";
}

export function portionUnits(product: Product | undefined, portionId: string): number {
  if (isMomoProduct(product) && portionId === PORTION_HALF) return 0.5;
  return 1;
}

export function portionPrice(product: Product, portionId: string): number {
  if (isMomoProduct(product) && portionId === PORTION_HALF) return product.halfPrice;
  return product.price;
}

export function normalizePortionId(
  product: Product | undefined,
  portionId?: string,
): string {
  if (!isMomoProduct(product)) return "";
  if (portionId === PORTION_HALF || portionId === PORTION_FULL) return portionId;
  return "";
}

export function migrateState(parsed: Partial<PosState>): PosState {
  const base = emptyState();
  const expenseCategories =
    parsed.expenseCategories?.length
      ? parsed.expenseCategories
      : base.expenseCategories;
  const products = parsed.products?.length
    ? parsed.products.map((p) => migrateProduct(p))
    : base.products;
  return {
    shopName: parsed.shopName || base.shopName,
    categories: parsed.categories?.length ? parsed.categories : base.categories,
    products,
    quickOrders: parsed.quickOrders ?? base.quickOrders,
    cart: (parsed.cart ?? []).map((line) => migrateCartLine(line, products)),
    orders: (parsed.orders ?? []).map((order) => ({
      ...order,
      items: order.items.map((line) => migrateOrderLine(line)),
    })),
    closedDays: parsed.closedDays ?? [],
    expenses: parsed.expenses ?? [],
    expenseCategories,
    stockBooks: collapseStockBooks(parsed.stockBooks ?? []),
    settings: {
      ...DEFAULT_SETTINGS,
      ...parsed.settings,
    },
  };
}

export function loadState(): PosState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    return migrateState(JSON.parse(raw) as Partial<PosState>);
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

export function sortedExpenseCategories(state: PosState): ExpenseCategory[] {
  return state.expenseCategories.slice().sort((a, b) => a.sortOrder - b.sortOrder);
}

export function enabledQuickOrders(state: PosState): QuickOrder[] {
  return state.quickOrders
    .filter((q) => q.enabled)
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function cartQty(
  state: PosState,
  productId: string,
  portionId?: string,
): number {
  return state.cart
    .filter(
      (l) =>
        l.productId === productId &&
        (portionId == null || l.portionId === portionId),
    )
    .reduce((sum, line) => sum + line.qty, 0);
}

export function cartReservedUnits(state: PosState, productId: string): number {
  const product = state.products.find((p) => p.id === productId);
  return roundHalfUnits(
    state.cart
      .filter((l) => l.productId === productId)
      .reduce((sum, line) => sum + line.qty * portionUnits(product, line.portionId), 0),
  );
}

export function cartLines(state: PosState): Array<
  CartLine &
    Product & { portionName: string; inventoryUnits: number }
> {
  return state.cart
    .map((line) => {
      const product = state.products.find((p) => p.id === line.productId);
      if (!product) return null;
      return {
        ...line,
        ...product,
        price: portionPrice(product, line.portionId),
        portionName: portionNameOf(line.portionId),
        inventoryUnits: portionUnits(product, line.portionId),
      };
    })
    .filter(
      (
        row,
      ): row is CartLine &
        Product & { portionName: string; inventoryUnits: number } => row !== null,
    );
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
    const portionId = isMomoProduct(product) ? PORTION_FULL : "";
    return product && product.active && canSell(state, product.id, Date.now(), portionId);
  });
}

export function stockBook(state: PosState, dateKey: string): DailyStockBook | undefined {
  return state.stockBooks.find((b) => b.dateKey === dateKey);
}

export function preparedQty(
  state: PosState,
  productId: string,
  now = Date.now(),
): number {
  const book = stockBook(state, todayKey(now));
  if (!book) return 0;
  return book.lines
    .filter((l) => l.productId === productId)
    .reduce((sum, l) => sum + l.opening + l.added, 0);
}

export function lineInventoryUnits(
  state: PosState,
  line: Pick<OrderLine, "productId" | "portionId" | "inventoryUnits">,
): number {
  if (line.inventoryUnits != null && line.inventoryUnits > 0) {
    return line.inventoryUnits;
  }
  const product = state.products.find((p) => p.id === line.productId);
  return portionUnits(product, line.portionId || (isMomoProduct(product) ? PORTION_FULL : ""));
}

export function soldUnitsToday(
  state: PosState,
  productId: string,
  now = Date.now(),
): number {
  return roundHalfUnits(
    todaysOrders(state, now).reduce(
      (sum, order) =>
        sum +
        order.items
          .filter((line) => line.productId === productId)
          .reduce((n, line) => n + line.qty * lineInventoryUnits(state, line), 0),
      0,
    ),
  );
}

export function soldQtyToday(
  state: PosState,
  productId: string,
  now = Date.now(),
): number {
  return soldUnitsToday(state, productId, now);
}

export function soldPortionCounts(
  state: PosState,
  productId: string,
  now = Date.now(),
): { full: number; half: number; single: number } {
  const product = state.products.find((p) => p.id === productId);
  let full = 0;
  let half = 0;
  let single = 0;
  for (const order of todaysOrders(state, now)) {
    for (const line of order.items) {
      if (line.productId !== productId) continue;
      if (line.portionId === PORTION_HALF || line.portionName === "Half") {
        half += line.qty;
      } else if (isMomoProduct(product) || line.portionId === PORTION_FULL) {
        full += line.qty;
      } else {
        single += line.qty;
      }
    }
  }
  return { full, half, single };
}

export function hasStockRecord(
  state: PosState,
  productId: string,
  now = Date.now(),
): boolean {
  const book = stockBook(state, todayKey(now));
  return Boolean(book?.lines.some((l) => l.productId === productId));
}

export function remainingStock(
  state: PosState,
  productId: string,
  now = Date.now(),
): number | null {
  const product = state.products.find((p) => p.id === productId);
  if (!product?.trackStock || !hasStockRecord(state, productId, now)) return null;
  return roundHalfUnits(
    Math.max(0, preparedQty(state, productId, now) - soldUnitsToday(state, productId, now)),
  );
}

export function availableUnits(
  state: PosState,
  productId: string,
  now = Date.now(),
): number | null {
  const remaining = remainingStock(state, productId, now);
  if (remaining == null) return null;
  return roundHalfUnits(Math.max(0, remaining - cartReservedUnits(state, productId)));
}

export function minSellUnits(product: Product | undefined): number {
  return isMomoProduct(product) ? 0.5 : 1;
}

export function canSell(
  state: PosState,
  productId: string,
  now = Date.now(),
  portionId?: string,
): boolean {
  const product = state.products.find((p) => p.id === productId);
  if (!product || !product.active || product.soldOut) return false;
  if (isMomoProduct(product) && portionId === PORTION_HALF && product.halfPrice <= 0) {
    return false;
  }
  const available = availableUnits(state, productId, now);
  if (available == null) return true;
  const units =
    portionId != null ? portionUnits(product, portionId) : minSellUnits(product);
  return available + 1e-9 >= units;
}

export function oversellMessage(
  state: PosState,
  productId: string,
  portionId: string,
  now = Date.now(),
): string | null {
  if (canSell(state, productId, now, portionId)) return null;
  const product = state.products.find((p) => p.id === productId);
  if (!product || !product.active || product.soldOut) return "Sold out";
  const remaining = remainingStock(state, productId, now);
  if (remaining == null) return "Sold out";
  const halves = Math.round(remaining * 2);
  if (halves <= 0) return "Sold out";
  if (halves === 1) return "Only 1 Half portion remaining.";
  const fulls = Math.floor(halves / 2);
  if (halves % 2 === 0) {
    return `Only ${fulls} Full portion${fulls === 1 ? "" : "s"} remaining.`;
  }
  return `Only ${formatFullEquivalent(remaining).replace(/^Sold Out$/, "0")} remaining.`;
}

export function addProductToCart(
  state: PosState,
  productId: string,
  portionId?: string,
  now = Date.now(),
): PosState {
  const product = state.products.find((p) => p.id === productId);
  const pid = normalizePortionId(product, portionId);
  if (isMomoProduct(product) && pid === "") return state;
  if (!canSell(state, productId, now, pid)) return state;
  const existing = state.cart.find(
    (l) => l.productId === productId && l.portionId === pid,
  );
  const cart = existing
    ? state.cart.map((l) =>
        l.productId === productId && l.portionId === pid ? { ...l, qty: l.qty + 1 } : l,
      )
    : [...state.cart, { productId, portionId: pid, qty: 1 }];
  return { ...state, cart };
}

export function addComboToCart(state: PosState, comboId: string): PosState {
  const combo = state.quickOrders.find((q) => q.id === comboId);
  if (!combo || !combo.enabled || !comboAvailable(state, combo)) return state;
  let next = state;
  for (const item of combo.items) {
    const product = next.products.find((p) => p.id === item.productId);
    const portionId = isMomoProduct(product) ? PORTION_FULL : "";
    for (let i = 0; i < item.qty; i += 1) {
      next = addProductToCart(next, item.productId, portionId);
    }
  }
  return next;
}

export function setCartQty(
  state: PosState,
  productId: string,
  qty: number,
  portionId?: string,
  now = Date.now(),
): PosState {
  const product = state.products.find((p) => p.id === productId);
  const pid =
    portionId != null
      ? normalizePortionId(product, portionId)
      : (state.cart.find((l) => l.productId === productId)?.portionId ??
        normalizePortionId(product, undefined));
  if (isMomoProduct(product) && portionId != null && pid === "") return state;
  const nextQty = Math.max(0, Math.floor(qty));
  const units = portionUnits(product, pid);
  const remaining = remainingStock(state, productId, now);
  const reservedOther = roundHalfUnits(
    cartReservedUnits(state, productId) - cartQty(state, productId, pid) * units,
  );
  const available =
    remaining == null ? null : roundHalfUnits(Math.max(0, remaining - reservedOther));
  const capped =
    available == null ? nextQty : Math.min(nextQty, Math.floor((available + 1e-9) / units));
  const cart =
    capped === 0
      ? state.cart.filter((l) => !(l.productId === productId && l.portionId === pid))
      : state.cart.some((l) => l.productId === productId && l.portionId === pid)
        ? state.cart.map((l) =>
            l.productId === productId && l.portionId === pid ? { ...l, qty: capped } : l,
          )
        : [...state.cart, { productId, portionId: pid, qty: capped }];
  return { ...state, cart };
}

export function removeFromCart(
  state: PosState,
  productId: string,
  portionId?: string,
): PosState {
  return {
    ...state,
    cart: state.cart.filter((l) =>
      portionId == null
        ? l.productId !== productId
        : !(l.productId === productId && l.portionId === portionId),
    ),
  };
}

export function clearCart(state: PosState): PosState {
  return { ...state, cart: [] };
}

export function nextOrderNumber(state: PosState, dateKey: string): number {
  const todays = state.orders.filter((o) => o.dateKey === dateKey);
  const max = todays.reduce((n, o) => Math.max(n, o.orderNumber), 0);
  return max + 1;
}

function applySoldOutFromStock(state: PosState, now = Date.now()): PosState {
  const products = state.products.map((product) => {
    if (!product.trackStock || !hasStockRecord(state, product.id, now)) {
      return product;
    }
    const left = remainingStock(state, product.id, now) ?? 0;
    if (left < minSellUnits(product)) return { ...product, soldOut: true };
    return product;
  });
  return { ...state, products };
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

  const needed = new Map<string, number>();
  for (const line of lines) {
    needed.set(
      line.productId,
      roundHalfUnits((needed.get(line.productId) ?? 0) + line.qty * line.inventoryUnits),
    );
  }
  for (const [productId, units] of needed) {
    const remaining = remainingStock(state, productId, now);
    if (remaining != null && remaining + 1e-9 < units) {
      return { state, order: null };
    }
  }

  const date = todayKey(now);
  const items: OrderLine[] = lines.map((line) => ({
    productId: line.productId,
    name: line.name,
    price: line.price,
    qty: line.qty,
    icon: line.icon,
    portionId: line.portionId,
    portionName: line.portionName,
    inventoryUnits: line.inventoryUnits,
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
  const next: PosState = {
    ...state,
    orders: [...state.orders, order],
    cart: [],
  };
  return { state: applySoldOutFromStock(next, now), order };
}

export function todaysOrders(state: PosState, now = Date.now()): Order[] {
  const date = todayKey(now);
  return state.orders.filter((o) => o.dateKey === date);
}

export function todaysExpenses(state: PosState, now = Date.now()): Expense[] {
  const date = todayKey(now);
  return state.expenses
    .filter((e) => e.dateKey === date)
    .slice()
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function expenseTotal(state: PosState, now = Date.now()): number {
  return todaysExpenses(state, now).reduce((sum, e) => sum + e.amount, 0);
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
    {
      productId: string;
      name: string;
      qty: number;
      revenue: number;
      inventoryConsumed: number;
      fullQty: number;
      halfQty: number;
      singleQty: number;
    }
  >();
  for (const order of orders) {
    for (const line of order.items) {
      const product = state.products.find((p) => p.id === line.productId);
      const prev = productMap.get(line.productId) ?? {
        productId: line.productId,
        name: line.name,
        qty: 0,
        revenue: 0,
        inventoryConsumed: 0,
        fullQty: 0,
        halfQty: 0,
        singleQty: 0,
      };
      prev.qty += line.qty;
      prev.revenue += line.qty * line.price;
      prev.inventoryConsumed = roundHalfUnits(
        prev.inventoryConsumed + line.qty * lineInventoryUnits(state, line),
      );
      if (line.portionId === PORTION_HALF || line.portionName === "Half") {
        prev.halfQty += line.qty;
      } else if (isMomoProduct(product) || line.portionId === PORTION_FULL) {
        prev.fullQty += line.qty;
      } else {
        prev.singleQty += line.qty;
      }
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

  const expenses = todaysExpenses(state, now).map((e) => ({
    id: e.id,
    name: e.name,
    categoryName:
      state.expenseCategories.find((c) => c.id === e.categoryId)?.name ?? "Other",
    amount: e.amount,
  }));
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  const stockRemaining = state.products
    .filter((p) => p.trackStock && p.active)
    .map((p) => {
      const prepared = preparedQty(state, p.id, now);
      const counts = soldPortionCounts(state, p.id, now);
      const sold = soldUnitsToday(state, p.id, now);
      return {
        productId: p.id,
        name: p.name,
        prepared,
        sold,
        remaining: roundHalfUnits(Math.max(0, prepared - sold)),
        soldFull: counts.full,
        soldHalf: counts.half,
        soldSingle: counts.single,
        productType: p.productType,
      };
    });

  return {
    dateKey,
    orderCount,
    itemCount,
    totalSales,
    cashSales,
    upiSales,
    averageOrderValue: orderCount === 0 ? 0 : Math.round(totalSales / orderCount),
    totalExpenses,
    dailyNet: totalSales - totalExpenses,
    expenses,
    productSales,
    categorySales: [...categoryMap.values()].sort((a, b) => b.revenue - a.revenue),
    topProducts: productSales.slice(0, 8).map((p) => ({
      name: p.name,
      qty: p.qty,
      revenue: p.revenue,
    })),
    stockRemaining,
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

export function productHasHistory(state: PosState, productId: string): boolean {
  return state.orders.some((order) =>
    order.items.some((line) => line.productId === productId),
  );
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

export function activateProduct(state: PosState, productId: string): PosState {
  return {
    ...state,
    products: state.products.map((p) =>
      p.id === productId ? { ...p, active: true } : p,
    ),
  };
}

export function deleteProduct(
  state: PosState,
  productId: string,
): { state: PosState; deleted: boolean } {
  if (productHasHistory(state, productId)) {
    return { state, deleted: false };
  }
  return {
    deleted: true,
    state: {
      ...state,
      products: state.products.filter((p) => p.id !== productId),
      cart: state.cart.filter((l) => l.productId !== productId),
      quickOrders: state.quickOrders.map((q) => ({
        ...q,
        items: q.items.filter((i) => i.productId !== productId),
      })),
      stockBooks: state.stockBooks.map((book) => ({
        ...book,
        lines: book.lines.filter((l) => l.productId !== productId),
      })),
    },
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

export function upsertExpense(state: PosState, expense: Expense): PosState {
  const exists = state.expenses.some((e) => e.id === expense.id);
  const expenses = exists
    ? state.expenses.map((e) => (e.id === expense.id ? expense : e))
    : [...state.expenses, expense];
  return { ...state, expenses };
}

export function deleteExpense(state: PosState, expenseId: string): PosState {
  return {
    ...state,
    expenses: state.expenses.filter((e) => e.id !== expenseId),
  };
}

export function upsertExpenseCategory(
  state: PosState,
  category: ExpenseCategory,
): PosState {
  const exists = state.expenseCategories.some((c) => c.id === category.id);
  const expenseCategories = exists
    ? state.expenseCategories.map((c) => (c.id === category.id ? category : c))
    : [...state.expenseCategories, category];
  return { ...state, expenseCategories };
}

function upsertStockLine(
  state: PosState,
  dateKey: string,
  patch: StockLine,
): PosState {
  const books = state.stockBooks.slice();
  const index = books.findIndex((b) => b.dateKey === dateKey);
  const book: DailyStockBook =
    index >= 0 ? books[index] : { dateKey, lines: [] };
  const lineIndex = book.lines.findIndex(
    (l) => l.productId === patch.productId,
  );
  const lines =
    lineIndex >= 0
      ? book.lines.map((l, i) => (i === lineIndex ? { ...l, ...patch } : l))
      : [...book.lines, patch];
  const nextBook = { dateKey, lines };
  if (index >= 0) books[index] = nextBook;
  else books.push(nextBook);
  return applySoldOutFromStock({ ...state, stockBooks: books });
}

export function setOpeningStock(
  state: PosState,
  productId: string,
  opening: number,
  now = Date.now(),
): PosState {
  const dateKey = todayKey(now);
  const book = stockBook(state, dateKey);
  const existing = book?.lines.find((l) => l.productId === productId);
  const next = upsertStockLine(state, dateKey, {
    productId,
    variantId: "",
    opening: Math.max(0, Math.floor(opening)),
    added: existing?.added ?? 0,
  });
  const remaining = remainingStock(next, productId, now);
  const product = next.products.find((p) => p.id === productId);
  if (remaining != null && remaining >= minSellUnits(product)) {
    return {
      ...next,
      products: next.products.map((p) =>
        p.id === productId ? { ...p, soldOut: false } : p,
      ),
    };
  }
  return next;
}

export function addPreparedStock(
  state: PosState,
  productId: string,
  qty: number,
  now = Date.now(),
): PosState {
  const add = Math.max(0, Math.floor(qty));
  if (add === 0) return state;
  const dateKey = todayKey(now);
  const book = stockBook(state, dateKey);
  const existing = book?.lines.find((l) => l.productId === productId);
  const next = upsertStockLine(state, dateKey, {
    productId,
    variantId: "",
    opening: existing?.opening ?? 0,
    added: (existing?.added ?? 0) + add,
  });
  const remaining = remainingStock(next, productId, now);
  const product = next.products.find((p) => p.id === productId);
  if (remaining != null && remaining >= minSellUnits(product)) {
    return {
      ...next,
      products: next.products.map((p) =>
        p.id === productId ? { ...p, soldOut: false } : p,
      ),
    };
  }
  return next;
}

export function variantLines(product: Product): Array<{ id: string; name: string }> {
  return [
    {
      id: "",
      name: isMomoProduct(product) ? "Full portions received today" : "Prepared today",
    },
  ];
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
    trackStock: false,
    productType: "single",
    halfPrice: 0,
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

export function createExpenseDraft(
  state: PosState,
  now = Date.now(),
): Expense {
  return {
    id: newId(),
    name: "",
    categoryId: sortedExpenseCategories(state)[0]?.id ?? "other",
    amount: 0,
    note: "",
    dateKey: todayKey(now),
    createdAt: now,
  };
}

export function checkPin(state: PosState, role: "staff" | "admin", pin: string): boolean {
  const expected = role === "admin" ? state.settings.adminPin : state.settings.staffPin;
  if (!expected) return true;
  return pin === expected;
}
