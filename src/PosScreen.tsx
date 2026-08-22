import { useState } from "react";
import {
  addComboToCart,
  addProductToCart,
  canSell,
  cartLines,
  cartQty,
  cartTotals,
  clearCart,
  comboAvailable,
  comboPrice,
  enabledQuickOrders,
  remainingStock,
  removeFromCart,
  setCartQty,
  sortedCategories,
  toggleSoldOut,
  visibleProducts,
} from "./pos";
import { rupees } from "./format";
import { setPosState, usePosState } from "./store";
import type { PaymentMethod } from "./types";

export function PosScreen({
  onPay,
  onFlash,
}: {
  onPay: (method: PaymentMethod) => void;
  onFlash: (message: string) => void;
}) {
  const state = usePosState();
  const [categoryId, setCategoryId] = useState("all");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const products = visibleProducts(state, categoryId, searchOpen ? query : "");
  const totals = cartTotals(state);
  const lines = cartLines(state);
  const combos = enabledQuickOrders(state);
  const categories = sortedCategories(state);

  return (
    <main className="screen pos-layout">
      <section className="menu-pane">
        <div className="cats">
          <button
            className={`chip ${categoryId === "all" ? "on" : ""}`}
            onClick={() => setCategoryId("all")}
            type="button"
          >
            All
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              className={`chip ${categoryId === category.id ? "on" : ""}`}
              onClick={() => setCategoryId(category.id)}
              type="button"
            >
              {category.name}
            </button>
          ))}
          <button
            className={`chip ${searchOpen ? "on" : ""}`}
            onClick={() => setSearchOpen((open) => !open)}
            type="button"
            aria-label="Search"
          >
            Search
          </button>
        </div>

        {searchOpen ? (
          <div className="search-row">
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a product"
              aria-label="Find a product"
            />
          </div>
        ) : null}

        {combos.length > 0 ? (
          <div className="combos" aria-label="Quick orders">
            {combos.map((combo) => (
              <button
                key={combo.id}
                className="combo"
                disabled={!comboAvailable(state, combo)}
                onClick={() => setPosState(addComboToCart(state, combo.id))}
                type="button"
              >
                {combo.name}
                <small>{rupees(comboPrice(state, combo))}</small>
              </button>
            ))}
          </div>
        ) : null}

        <div className="grid">
          {products.map((product) => {
            const qty = cartQty(state, product.id);
            const sellable = canSell(state, product.id);
            const left = remainingStock(state, product.id);
            return (
              <article
                key={product.id}
                className={`product ${sellable ? "" : "sold"}`}
              >
                <button
                  className="product-main"
                  disabled={!sellable}
                  onClick={() => {
                    setPosState(addProductToCart(state, product.id));
                    onFlash("✓ Added");
                  }}
                  type="button"
                >
                  {product.imageUrl ? (
                    <img className="thumb" src={product.imageUrl} alt="" />
                  ) : (
                    <span className="icon">{product.icon}</span>
                  )}
                  <span className="name">{product.name}</span>
                  <span className="price">{rupees(product.price)}</span>
                  {qty > 0 ? <span className="qty-badge">× {qty}</span> : null}
                  {!sellable ? <span className="qty-badge">Sold out</span> : null}
                  {sellable && left != null ? (
                    <span className="stock-left">{left} left</span>
                  ) : null}
                </button>
                <button
                  className={`stock-btn ${product.soldOut ? "out" : ""}`}
                  onClick={() => setPosState(toggleSoldOut(state, product.id))}
                  type="button"
                >
                  {product.soldOut ? "Mark available" : "Available"}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <aside className="order-pane">
        <div className="order-head">
          <div>
            <small>Current order</small>
            <div>{totals.itemCount} items</div>
          </div>
          <b>{rupees(totals.total)}</b>
        </div>

        <div className="lines">
          {lines.length === 0 ? (
            <div className="line">
              <div className="meta">
                Tap food to start
                <span>Same item again adds +1</span>
              </div>
            </div>
          ) : (
            lines.map((line) => (
              <div className="line" key={line.productId}>
                <div className="meta">
                  {line.icon} {line.name}
                  <span>{rupees(line.price * line.qty)}</span>
                </div>
                <div className="stepper">
                  <button
                    type="button"
                    aria-label={`Decrease ${line.name}`}
                    onClick={() =>
                      setPosState(setCartQty(state, line.productId, line.qty - 1))
                    }
                  >
                    −
                  </button>
                  <strong>{line.qty}</strong>
                  <button
                    type="button"
                    aria-label={`Increase ${line.name}`}
                    onClick={() =>
                      setPosState(setCartQty(state, line.productId, line.qty + 1))
                    }
                  >
                    +
                  </button>
                  <button
                    className="remove-btn"
                    type="button"
                    onClick={() => setPosState(removeFromCart(state, line.productId))}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {lines.length > 0 ? (
          <button
            className="text-btn"
            type="button"
            onClick={() => {
              setPosState(clearCart(state));
              onFlash("Order cleared");
            }}
          >
            Clear current order
          </button>
        ) : null}

        <div className="pay">
          <button
            className="cash"
            disabled={totals.total <= 0}
            onClick={() => onPay("CASH")}
            type="button"
          >
            CASH {rupees(totals.total)}
          </button>
          <button
            className="upi"
            disabled={totals.total <= 0}
            onClick={() => onPay("UPI")}
            type="button"
          >
            UPI {rupees(totals.total)}
          </button>
        </div>
      </aside>
    </main>
  );
}
