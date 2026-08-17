import { useMemo, useState } from "react";
import { FOOD_ICONS } from "./seed";
import {
  addComboToCart,
  addProductToCart,
  buildEod,
  cartLines,
  cartQty,
  cartTotals,
  comboAvailable,
  comboPrice,
  completeOrder,
  createCategoryDraft,
  createProductDraft,
  deactivateProduct,
  deleteCategory,
  deleteQuickOrder,
  enabledQuickOrders,
  moveSort,
  removeFromCart,
  setCartQty,
  sortedCategories,
  toggleSoldOut,
  upsertCategory,
  upsertProduct,
  upsertQuickOrder,
  visibleProducts,
  closeDay,
} from "./pos";
import { orderLabel, rupees } from "./format";
import { setPosState, usePosState } from "./store";
import type {
  AdminTab,
  Category,
  PaymentMethod,
  Product,
  QuickOrder,
  Screen,
} from "./types";

export function App() {
  const state = usePosState();
  const [screen, setScreen] = useState<Screen>("pos");
  const [toast, setToast] = useState("");
  const eod = useMemo(() => buildEod(state), [state]);

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 1600);
  }

  function pay(method: PaymentMethod) {
    const result = completeOrder(state, method);
    if (!result.order) return;
    setPosState(result.state);
    flash(`✓ Order ${orderLabel(result.order.orderNumber)} Saved`);
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <b>{state.shopName.toUpperCase()}</b>
          <span>Counter POS</span>
        </div>
        <button className="today-chip" onClick={() => setScreen("sales")} type="button">
          <small>Today</small>
          <strong>{rupees(eod.totalSales)}</strong>
          <em>{eod.orderCount} orders</em>
        </button>
        <button
          className={`icon-btn ${screen === "admin" ? "active" : ""}`}
          onClick={() => setScreen(screen === "admin" ? "pos" : "admin")}
          type="button"
          aria-label="Menu setup"
        >
          ⚙
        </button>
      </header>

      {toast ? <div className="toast">{toast}</div> : null}

      {screen === "pos" ? (
        <PosScreen onPay={pay} />
      ) : screen === "sales" ? (
        <SalesScreen onBack={() => setScreen("pos")} onFlash={flash} />
      ) : (
        <AdminScreen onBack={() => setScreen("pos")} />
      )}
    </div>
  );
}

function PosScreen({ onPay }: { onPay: (method: PaymentMethod) => void }) {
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
            return (
              <article
                key={product.id}
                className={`product ${product.soldOut ? "sold" : ""}`}
              >
                <button
                  className="product-main"
                  disabled={product.soldOut}
                  onClick={() => setPosState(addProductToCart(state, product.id))}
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
                  {product.soldOut ? <span className="qty-badge">Sold out</span> : null}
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

function SalesScreen({
  onBack,
  onFlash,
}: {
  onBack: () => void;
  onFlash: (message: string) => void;
}) {
  const state = usePosState();
  const eod = buildEod(state);

  return (
    <main className="screen panel">
      <button className="back" onClick={onBack} type="button">
        ← Back to POS
      </button>
      <section className="card">
        <small>Today&apos;s sales</small>
        <p className="hero-total">{rupees(eod.totalSales)}</p>
        <div className="stats">
          <div className="stat">
            <span>Orders</span>
            <b>{eod.orderCount}</b>
          </div>
          <div className="stat">
            <span>Items</span>
            <b>{eod.itemCount}</b>
          </div>
          <div className="stat">
            <span>Cash</span>
            <b>{rupees(eod.cashSales)}</b>
          </div>
          <div className="stat">
            <span>UPI</span>
            <b>{rupees(eod.upiSales)}</b>
          </div>
        </div>
        <div className="list-row">
          <span>Average order</span>
          <span>{rupees(eod.averageOrderValue)}</span>
        </div>
      </section>

      <section className="card">
        <strong>Top products</strong>
        {eod.topProducts.length === 0 ? (
          <p>No orders yet today.</p>
        ) : (
          eod.topProducts.map((row) => (
            <div className="list-row" key={row.name}>
              <span>{row.name}</span>
              <span>{row.qty}</span>
            </div>
          ))
        )}
      </section>

      <section className="card">
        <strong>Category sales</strong>
        {eod.categorySales.map((row) => (
          <div className="list-row" key={row.categoryId}>
            <span>{row.name}</span>
            <span>{rupees(row.revenue)}</span>
          </div>
        ))}
      </section>

      <section className="card">
        <strong>Product-wise</strong>
        {eod.productSales.map((row) => (
          <div className="list-row" key={row.productId}>
            <span>
              {row.name} · {row.qty}
            </span>
            <span>{rupees(row.revenue)}</span>
          </div>
        ))}
      </section>

      <button
        className="primary"
        type="button"
        onClick={() => {
          const result = closeDay(state);
          setPosState(result.state);
          onFlash("Day snapshot saved");
        }}
      >
        Close day
      </button>
    </main>
  );
}

function AdminScreen({ onBack }: { onBack: () => void }) {
  const state = usePosState();
  const [tab, setTab] = useState<AdminTab>("products");
  const [editing, setEditing] = useState<Product | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingCombo, setEditingCombo] = useState<QuickOrder | null>(null);

  return (
    <main className="screen panel">
      <button className="back" onClick={onBack} type="button">
        ← Back to POS
      </button>
      <div className="admin-tabs">
        {(["products", "categories", "combos"] as AdminTab[]).map((id) => (
          <button
            key={id}
            className={`chip ${tab === id ? "on" : ""}`}
            onClick={() => setTab(id)}
            type="button"
          >
            {id}
          </button>
        ))}
      </div>

      {tab === "products" ? (
        <>
          <button
            className="primary"
            type="button"
            onClick={() =>
              setEditing(
                createProductDraft(state, {
                  name: "",
                  price: 0,
                  categoryId: sortedCategories(state)[0]?.id ?? "",
                }),
              )
            }
          >
            Add product
          </button>
          {state.products
            .slice()
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((product) => (
              <article className="card" key={product.id}>
                <strong>
                  {product.icon} {product.name} {product.active ? "" : "(hidden)"}
                </strong>
                <div>
                  {rupees(product.price)} ·{" "}
                  {sortedCategories(state).find((c) => c.id === product.categoryId)?.name}
                </div>
                <div className="row-actions">
                  <button
                    className="secondary"
                    type="button"
                    onClick={() => setEditing(product)}
                  >
                    Edit
                  </button>
                  <button
                    className="chip"
                    type="button"
                    onClick={() =>
                      setPosState({
                        ...state,
                        products: moveSort(state.products, product.id, -1),
                      })
                    }
                  >
                    Up
                  </button>
                  <button
                    className="chip"
                    type="button"
                    onClick={() =>
                      setPosState({
                        ...state,
                        products: moveSort(state.products, product.id, 1),
                      })
                    }
                  >
                    Down
                  </button>
                  <button
                    className={`stock-btn ${product.soldOut ? "out" : ""}`}
                    type="button"
                    onClick={() => setPosState(toggleSoldOut(state, product.id))}
                  >
                    {product.soldOut ? "Sold out" : "Available"}
                  </button>
                  {product.active ? (
                    <button
                      className="danger"
                      type="button"
                      onClick={() => setPosState(deactivateProduct(state, product.id))}
                    >
                      Hide
                    </button>
                  ) : (
                    <button
                      className="secondary"
                      type="button"
                      onClick={() =>
                        setPosState(upsertProduct(state, { ...product, active: true }))
                      }
                    >
                      Show
                    </button>
                  )}
                </div>
              </article>
            ))}
        </>
      ) : null}

      {tab === "categories" ? (
        <>
          <button
            className="primary"
            type="button"
            onClick={() => setEditingCategory(createCategoryDraft(state, "New category"))}
          >
            Add category
          </button>
          {sortedCategories(state).map((category) => (
            <article className="card" key={category.id}>
              <strong>{category.name}</strong>
              <div className="row-actions">
                <button
                  className="secondary"
                  type="button"
                  onClick={() => setEditingCategory(category)}
                >
                  Rename
                </button>
                <button
                  className="chip"
                  type="button"
                  onClick={() =>
                    setPosState({
                      ...state,
                      categories: moveSort(state.categories, category.id, -1),
                    })
                  }
                >
                  Up
                </button>
                <button
                  className="chip"
                  type="button"
                  onClick={() =>
                    setPosState({
                      ...state,
                      categories: moveSort(state.categories, category.id, 1),
                    })
                  }
                >
                  Down
                </button>
                <button
                  className="danger"
                  type="button"
                  onClick={() => setPosState(deleteCategory(state, category.id))}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </>
      ) : null}

      {tab === "combos" ? (
        <>
          <button
            className="primary"
            type="button"
            onClick={() =>
              setEditingCombo({
                id: crypto.randomUUID(),
                name: "",
                items: [],
                comboPrice: null,
                sortOrder: state.quickOrders.length,
                enabled: true,
              })
            }
          >
            Add quick order
          </button>
          {state.quickOrders.map((combo) => (
            <article className="card" key={combo.id}>
              <strong>{combo.name || "Untitled combo"}</strong>
              <div>{combo.enabled ? "Shown on POS" : "Hidden"}</div>
              <div className="row-actions">
                <button
                  className="secondary"
                  type="button"
                  onClick={() => setEditingCombo(combo)}
                >
                  Edit
                </button>
                <button
                  className="danger"
                  type="button"
                  onClick={() => setPosState(deleteQuickOrder(state, combo.id))}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </>
      ) : null}

      {editing ? (
        <ProductEditor
          product={editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {editingCategory ? (
        <CategoryEditor
          category={editingCategory}
          onClose={() => setEditingCategory(null)}
        />
      ) : null}
      {editingCombo ? (
        <ComboEditor combo={editingCombo} onClose={() => setEditingCombo(null)} />
      ) : null}
    </main>
  );
}

function ProductEditor({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const state = usePosState();
  const [draft, setDraft] = useState(product);

  return (
    <section className="card">
      <strong>{product.name ? "Edit product" : "New product"}</strong>
      <label className="field">
        <span>Name</span>
        <input
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
      </label>
      <label className="field">
        <span>Price</span>
        <input
          inputMode="numeric"
          value={String(draft.price)}
          onChange={(e) =>
            setDraft({ ...draft, price: Number(e.target.value.replace(/[^\d]/g, "")) || 0 })
          }
        />
      </label>
      <label className="field">
        <span>Category</span>
        <select
          value={draft.categoryId}
          onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}
        >
          {sortedCategories(state).map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Image URL (optional)</span>
        <input
          value={draft.imageUrl}
          onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })}
          placeholder="https://..."
        />
      </label>
      <div className="field">
        <span>Icon</span>
        <div className="icons">
          {FOOD_ICONS.map((icon) => (
            <button
              key={icon}
              className={draft.icon === icon ? "on" : ""}
              type="button"
              onClick={() => setDraft({ ...draft, icon })}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>
      <div className="row-actions">
        <button
          className="primary"
          type="button"
          onClick={() => {
            if (!draft.name.trim() || draft.price <= 0) return;
            setPosState(upsertProduct(state, { ...draft, name: draft.name.trim() }));
            onClose();
          }}
        >
          Save
        </button>
        <button className="chip" type="button" onClick={onClose}>
          Cancel
        </button>
      </div>
    </section>
  );
}

function CategoryEditor({
  category,
  onClose,
}: {
  category: Category;
  onClose: () => void;
}) {
  const state = usePosState();
  const [name, setName] = useState(category.name);

  return (
    <section className="card">
      <label className="field">
        <span>Category name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="row-actions">
        <button
          className="primary"
          type="button"
          onClick={() => {
            if (!name.trim()) return;
            setPosState(upsertCategory(state, { ...category, name: name.trim() }));
            onClose();
          }}
        >
          Save
        </button>
        <button className="chip" type="button" onClick={onClose}>
          Cancel
        </button>
      </div>
    </section>
  );
}

function ComboEditor({
  combo,
  onClose,
}: {
  combo: QuickOrder;
  onClose: () => void;
}) {
  const state = usePosState();
  const [draft, setDraft] = useState(combo);
  const activeProducts = state.products.filter((p) => p.active);

  function qty(productId: string) {
    return draft.items.find((i) => i.productId === productId)?.qty ?? 0;
  }

  function setQty(productId: string, nextQty: number) {
    const items = draft.items.filter((i) => i.productId !== productId);
    if (nextQty > 0) items.push({ productId, qty: nextQty });
    setDraft({ ...draft, items });
  }

  return (
    <section className="card">
      <label className="field">
        <span>Quick order name</span>
        <input
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
      </label>
      <label className="field">
        <span>Combo price (blank = sum of items)</span>
        <input
          inputMode="numeric"
          value={draft.comboPrice == null ? "" : String(draft.comboPrice)}
          onChange={(e) => {
            const raw = e.target.value.replace(/[^\d]/g, "");
            setDraft({ ...draft, comboPrice: raw ? Number(raw) : null });
          }}
        />
      </label>
      {activeProducts.map((product) => (
        <div className="list-row" key={product.id}>
          <span>
            {product.icon} {product.name}
          </span>
          <div className="stepper">
            <button type="button" onClick={() => setQty(product.id, Math.max(0, qty(product.id) - 1))}>
              −
            </button>
            <strong>{qty(product.id)}</strong>
            <button type="button" onClick={() => setQty(product.id, qty(product.id) + 1)}>
              +
            </button>
          </div>
        </div>
      ))}
      <div className="row-actions">
        <button
          className="primary"
          type="button"
          onClick={() => {
            if (!draft.name.trim() || draft.items.length === 0) return;
            setPosState(
              upsertQuickOrder(state, { ...draft, name: draft.name.trim() }),
            );
            onClose();
          }}
        >
          Save
        </button>
        <button
          className="chip"
          type="button"
          onClick={() =>
            setDraft({ ...draft, enabled: !draft.enabled })
          }
        >
          {draft.enabled ? "Visible" : "Hidden"}
        </button>
        <button className="chip" type="button" onClick={onClose}>
          Cancel
        </button>
      </div>
    </section>
  );
}
