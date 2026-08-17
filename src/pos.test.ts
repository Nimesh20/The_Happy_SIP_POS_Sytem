import { describe, expect, it } from "vitest";
import {
  addComboToCart,
  addProductToCart,
  buildEod,
  cartQty,
  cartTotals,
  completeOrder,
  emptyState,
  removeFromCart,
  setCartQty,
  toggleSoldOut,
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
    expect(names[0] < names[1]).toBe(false);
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
    expect(eod.topProducts[0]).toEqual({ name: "French Fries", qty: 2 });
    expect(eod.averageOrderValue).toBe(140);
  });
});
