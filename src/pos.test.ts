import { describe, expect, it } from "vitest";
import {
  addComboToCart,
  addPreparedStock,
  addProductToCart,
  buildEod,
  canSell,
  cartQty,
  cartTotals,
  completeOrder,
  deactivateProduct,
  deleteExpense,
  deleteProduct,
  emptyState,
  migrateState,
  productHasHistory,
  remainingStock,
  removeFromCart,
  setCartQty,
  setOpeningStock,
  toggleSoldOut,
  upsertExpense,
  visibleProducts,
} from "./pos";

describe("rush-hour POS cart", () => {
  it("increments quantity on each product tap without a second screen", () => {
    let state = emptyState();
    state = addProductToCart(state, "chicken-momos");
    state = addProductToCart(state, "chicken-momos");
    state = addProductToCart(state, "chicken-momos");
    expect(cartQty(state, "chicken-momos")).toBe(3);
    expect(cartTotals(state)).toEqual({ itemCount: 3, total: 360 });
  });

  it("does not add sold-out products", () => {
    let state = emptyState();
    state = toggleSoldOut(state, "chicken-momos");
    state = addProductToCart(state, "chicken-momos");
    expect(cartQty(state, "chicken-momos")).toBe(0);
  });

  it("lets staff reduce quantity and remove a line in place", () => {
    let state = emptyState();
    state = addProductToCart(state, "french-fries");
    state = addProductToCart(state, "french-fries");
    state = setCartQty(state, "french-fries", 1);
    expect(cartQty(state, "french-fries")).toBe(1);
    state = removeFromCart(state, "french-fries");
    expect(cartQty(state, "french-fries")).toBe(0);
  });

  it("adds a quick-order combo in one action", () => {
    let state = emptyState();
    state = addComboToCart(state, "fries-oreo");
    expect(cartQty(state, "french-fries")).toBe(1);
    expect(cartQty(state, "oreo-shake")).toBe(1);
    expect(cartTotals(state).total).toBe(200);
  });
});

describe("payment and auto-complete", () => {
  it("only accepts CASH or UPI and then resets the cart", () => {
    let state = emptyState();
    state = addProductToCart(state, "oreo-shake");
    const cash = completeOrder(state, "CASH", Date.parse("2026-08-17T10:00:00+05:30"));
    expect(cash.order?.payment).toBe("CASH");
    expect(cash.order?.total).toBe(120);
    expect(cash.order?.orderNumber).toBe(1);
    expect(cash.state.cart).toEqual([]);

    const again = addProductToCart(cash.state, "kitkat-shake");
    const upi = completeOrder(again, "UPI", Date.parse("2026-08-17T10:01:00+05:30"));
    expect(upi.order?.payment).toBe("UPI");
    expect(upi.order?.orderNumber).toBe(2);
  });

  it("rejects completing an empty cart", () => {
    const result = completeOrder(emptyState(), "CASH");
    expect(result.order).toBeNull();
  });
});

describe("menu order and EOD", () => {
  it("shows products by owner sort order, not alphabetically", () => {
    const names = visibleProducts(emptyState(), "all", "").map((p) => p.name);
    expect(names.slice(0, 5)).toEqual([
      "French Fries",
      "Chicken Momos",
      "Paneer Momos",
      "Oreo Shake",
      "KitKat Shake",
    ]);
  });

  it("builds today's sales, cash/upi split, and top products automatically", () => {
    let state = emptyState();
    const t = Date.parse("2026-08-17T18:00:00+05:30");
    state = addProductToCart(state, "french-fries");
    state = addProductToCart(state, "french-fries");
    const a = completeOrder(state, "CASH", t);
    state = a.state;
    state = addProductToCart(state, "chicken-momos");
    const b = completeOrder(state, "UPI", t + 1000);
    const eod = buildEod(b.state, t);
    expect(eod.orderCount).toBe(2);
    expect(eod.itemCount).toBe(3);
    expect(eod.cashSales).toBe(160);
    expect(eod.upiSales).toBe(120);
    expect(eod.totalSales).toBe(280);
    expect(eod.topProducts[0]).toEqual({
      name: "French Fries",
      qty: 2,
      revenue: 160,
    });
    expect(eod.averageOrderValue).toBe(140);
  });
});

describe("product delete vs deactivate", () => {
  it("deletes a product that was never sold", () => {
    const result = deleteProduct(emptyState(), "cheese-balls");
    expect(result.deleted).toBe(true);
    expect(result.state.products.find((p) => p.id === "cheese-balls")).toBeUndefined();
  });

  it("refuses to delete a product used in an order and keeps the receipt name", () => {
    let state = emptyState();
    const t = Date.parse("2026-08-17T18:00:00+05:30");
    state = addProductToCart(state, "french-fries");
    state = completeOrder(state, "CASH", t).state;
    expect(productHasHistory(state, "french-fries")).toBe(true);
    const result = deleteProduct(state, "french-fries");
    expect(result.deleted).toBe(false);
    expect(result.state.products.find((p) => p.id === "french-fries")).toBeTruthy();
    state = deactivateProduct(result.state, "french-fries");
    expect(visibleProducts(state, "all", "").find((p) => p.id === "french-fries")).toBeUndefined();
    expect(state.orders[0].items[0].name).toBe("French Fries");
    expect(state.orders[0].items[0].price).toBe(80);
  });
});

describe("expenses stay separate from sales", () => {
  it("does not change sales totals and computes daily net separately", () => {
    let state = emptyState();
    const t = Date.parse("2026-08-17T18:00:00+05:30");
    state = addProductToCart(state, "oreo-shake");
    state = completeOrder(state, "UPI", t).state;
    state = upsertExpense(state, {
      id: "e1",
      name: "Chicken",
      categoryId: "raw",
      amount: 500,
      note: "",
      dateKey: "2026-08-17",
      createdAt: t,
    });
    const eod = buildEod(state, t);
    expect(eod.totalSales).toBe(120);
    expect(eod.upiSales).toBe(120);
    expect(eod.totalExpenses).toBe(500);
    expect(eod.dailyNet).toBe(-380);
    state = deleteExpense(state, "e1");
    expect(buildEod(state, t).totalExpenses).toBe(0);
    expect(buildEod(state, t).totalSales).toBe(120);
  });
});

describe("daily stock", () => {
  it("decreases remaining stock on sale and sold-out at zero", () => {
    let state = emptyState();
    const t = Date.parse("2026-08-17T18:00:00+05:30");
    state = {
      ...state,
      products: state.products.map((p) =>
        p.id === "chicken-momos" ? { ...p, trackStock: true } : p,
      ),
    };
    state = setOpeningStock(state, "chicken-momos", "", 2, t);
    expect(remainingStock(state, "chicken-momos", t)).toBe(2);
    state = addProductToCart(state, "chicken-momos");
    state = addProductToCart(state, "chicken-momos");
    state = completeOrder(state, "CASH", t).state;
    expect(remainingStock(state, "chicken-momos", t)).toBe(0);
    expect(canSell(state, "chicken-momos", t)).toBe(false);
    state = addPreparedStock(state, "chicken-momos", "", 5, t);
    expect(remainingStock(state, "chicken-momos", t)).toBe(5);
    expect(canSell(state, "chicken-momos", t)).toBe(true);
  });
});

describe("migration", () => {
  it("keeps historical orders when new fields are missing", () => {
    const migrated = migrateState({
      shopName: "Happy Sip",
      orders: [
        {
          id: "o1",
          orderNumber: 4,
          dateKey: "2026-08-17",
          createdAt: 1,
          payment: "CASH",
          items: [
            {
              productId: "french-fries",
              name: "French Fries",
              price: 80,
              qty: 1,
              icon: "🍟",
            },
          ],
          itemCount: 1,
          total: 80,
        },
      ],
      products: [
        {
          id: "french-fries",
          name: "French Fries",
          price: 80,
          categoryId: "fries",
          icon: "🍟",
          imageUrl: "",
          active: true,
          soldOut: false,
          sortOrder: 0,
        } as never,
      ],
    });
    expect(migrated.orders[0].total).toBe(80);
    expect(migrated.expenses).toEqual([]);
    expect(migrated.products[0].trackStock).toBe(false);
    expect(migrated.expenseCategories.length).toBeGreaterThan(0);
  });
});
