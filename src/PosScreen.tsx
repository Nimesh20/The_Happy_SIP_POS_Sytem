import { useEffect, useState } from "react";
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
  isMomoProduct,
  nextOrderNumber,
  oversellMessage,
  PORTION_FULL,
  PORTION_HALF,
  remainingStock,
  removeFromCart,
  setCartQty,
  sortedCategories,
  toggleSoldOut,
  visibleProducts,
} from "./pos";
import { formatFullEquivalent, lineDisplayName, orderLabel, rupees, todayKey } from "./format";
import { setPosState, usePosState } from "./store";
import type { PaymentMethod, Product } from "./types";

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
  const [orderOpen, setOrderOpen] = useState(false);
  const [picking, setPicking] = useState<Product | null>(null);
  const products = visibleProducts(state, categoryId, searchOpen ? query : "");
  const totals = cartTotals(state);
  const lines = cartLines(state);
  const combos = enabledQuickOrders(state);
  const categories = sortedCategories(state);
  const upcoming = nextOrderNumber(state, todayKey());

  useEffect(() => {
    if (totals.itemCount === 0) setOrderOpen(false);
  }, [totals.itemCount]);

  function addSingle(productId: string) {
    const blocked = oversellMessage(state, productId, "");
    if (blocked && !canSell(state, productId)) {
      onFlash(blocked);
      return;
    }
    const next = addProductToCart(state, productId);
    if (cartQty(next, productId) === cartQty(state, productId)) {
      onFlash(oversellMessage(state, productId, "") ?? "Sold out");
      return;
    }
    setPosState(next);
    onFlash("✓ Added");
  }

  function addPortion(product: Product, portionId: string) {
    const blocked = oversellMessage(state, product.id, portionId);
    if (blocked) {
      onFlash(blocked);
      return;
    }
    setPosState(addProductToCart(state, product.id, portionId));
    onFlash("✓ Added");
  }

  function openProduct(product: Product) {
    if (isMomoProduct(product)) {
      if (!canSell(state, product.id)) {
        onFlash(oversellMessage(state, product.id, PORTION_HALF) ?? "Sold out");
        return;
      }
      setPicking(product);
      return;
    }
    addSingle(product.id);
  }

  const orderBody = (
    <>
      <div className="order-head">
        <div>
          <small>Current order</small>
          <div>Order {orderLabel(upcoming)}</div>
        </div>
        <button
          className="sheet-close"
          type="button"
          aria-label="Close order"
          onClick={() => setOrderOpen(false)}
        >
          ×
        </button>
      </div>

      <div className="lines">
        {lines.length === 0 ? (
          <div className="order-empty">
            <div className="empty-icon">🛒</div>
            <strong>Your order is empty</strong>
            <span>Tap a product to get started.</span>
          </div>
        ) : (
          lines.map((line) => (
            <div className="line" key={`${line.productId}-${line.portionId}`}>
              <div className="meta">
                {line.icon} {lineDisplayName(line.name, line.portionName)}
                <span>
                  {line.portionName ? `${line.portionName} × ${line.qty}` : `${line.qty} ×`}{" "}
                  {rupees(line.price)}
                </span>
              </div>
              <div className="line-right">
                <strong>{rupees(line.price * line.qty)}</strong>
                <button
                  className="remove-btn"
                  type="button"
                  onClick={() =>
                    setPosState(removeFromCart(state, line.productId, line.portionId))
                  }
                >
                  Remove
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="order-total">
        <span>{totals.itemCount} items</span>
        <div>
          <small>Total</small>
          <b>{rupees(totals.total)}</b>
        </div>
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
    </>
  );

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

        <div className="grid-scroll">
          <div className="grid">
            {products.map((product) => {
            const qty = cartQty(state, product.id);
            const sellable = canSell(state, product.id);
            const left = remainingStock(state, product.id);
            const low = left != null && left > 0 && left <= 3;
            const momo = isMomoProduct(product);
            const fullQty = cartQty(state, product.id, PORTION_FULL);
            const halfQty = cartQty(state, product.id, PORTION_HALF);
            return (
              <article
                key={product.id}
                className={`product ${qty > 0 ? "in-order" : ""} ${sellable ? "" : "sold"}`}
              >
                <button
                  className="product-main"
                  disabled={!sellable}
                  onClick={() => openProduct(product)}
                  type="button"
                >
                  {product.imageUrl ? (
                    <img className="thumb" src={product.imageUrl} alt="" />
                  ) : (
                    <span className="icon">{product.icon}</span>
                  )}
                  <span className="name">{product.name}</span>
                  <span className="price">{rupees(product.price)}</span>
                </button>
                <div className="product-foot">
                  <button
                    className={`avail ${!sellable ? "out" : ""} ${low ? "low" : ""}`}
                    type="button"
                    onClick={() => setPosState(toggleSoldOut(state, product.id))}
                  >
                    {!sellable
                      ? "SOLD OUT"
                      : left != null
                        ? momo
                          ? `● ${formatFullEquivalent(left)}`
                          : `● ${left} left`
                        : "● Available"}
                  </button>
                  {qty > 0 ? (
                    <div className="card-stepper">
                      <button
                        type="button"
                        aria-label={`Decrease ${product.name}`}
                        onClick={() => {
                          if (momo) {
                            if (fullQty && halfQty) {
                              setPicking(product);
                              return;
                            }
                            const portionId = halfQty ? PORTION_HALF : PORTION_FULL;
                            const current = halfQty || fullQty;
                            setPosState(
                              setCartQty(state, product.id, current - 1, portionId),
                            );
                            return;
                          }
                          setPosState(setCartQty(state, product.id, qty - 1));
                        }}
                      >
                        −
                      </button>
                      <strong>{qty}</strong>
                      <button
                        type="button"
                        aria-label={`Increase ${product.name}`}
                        disabled={!sellable}
                        onClick={() => openProduct(product)}
                      >
                        +
                      </button>
                    </div>
                  ) : (
                    <button
                      className="add-plus"
                      disabled={!sellable}
                      type="button"
                      aria-label={`Add ${product.name}`}
                      onClick={() => openProduct(product)}
                    >
                      +
                    </button>
                  )}
                </div>
              </article>
            );
            })}
          </div>
        </div>
      </section>

      <button
        className="order-dock"
        type="button"
        onClick={() => setOrderOpen(true)}
      >
        <span className="order-dock-left">
          🛒 {totals.itemCount} {totals.itemCount === 1 ? "item" : "items"}
        </span>
        <strong className="order-dock-right">{rupees(totals.total)} ›</strong>
      </button>

      {orderOpen ? (
        <button
          className="order-backdrop"
          type="button"
          aria-label="Close order"
          onClick={() => setOrderOpen(false)}
        />
      ) : null}

      <aside className={`order-pane ${orderOpen ? "open" : ""}`}>{orderBody}</aside>

      {picking ? (
        <>
          <button
            className="portion-backdrop"
            type="button"
            aria-label="Close portion picker"
            onClick={() => setPicking(null)}
          />
          <aside className="portion-sheet" role="dialog" aria-label="Choose portion">
            <div className="order-head">
              <div>
                <small>Choose portion</small>
                <div>
                  {picking.icon} {picking.name}
                </div>
              </div>
              <button
                className="sheet-close"
                type="button"
                aria-label="Close"
                onClick={() => setPicking(null)}
              >
                ×
              </button>
            </div>
            {[PORTION_FULL, PORTION_HALF].map((portionId) => {
              const available = canSell(state, picking.id, Date.now(), portionId);
              const qty = cartQty(state, picking.id, portionId);
              const price = portionId === PORTION_HALF ? picking.halfPrice : picking.price;
              const label = portionId === PORTION_FULL ? "FULL" : "HALF";
              return (
                <div className={`portion-choice ${available ? "" : "sold"}`} key={portionId}>
                  <button
                    type="button"
                    className="portion-add"
                    disabled={!available && qty === 0}
                    onClick={() => addPortion(picking, portionId)}
                  >
                    <strong>
                      {label} {rupees(price)}
                    </strong>
                    <span>{available ? "Available" : "SOLD OUT"}</span>
                  </button>
                  {qty > 0 ? (
                    <div className="card-stepper">
                      <button
                        type="button"
                        aria-label={`Decrease ${label}`}
                        onClick={() =>
                          setPosState(setCartQty(state, picking.id, qty - 1, portionId))
                        }
                      >
                        −
                      </button>
                      <strong>{qty}</strong>
                      <button
                        type="button"
                        aria-label={`Increase ${label}`}
                        disabled={!available}
                        onClick={() => addPortion(picking, portionId)}
                      >
                        +
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </aside>
        </>
      ) : null}
    </main>
  );
}
