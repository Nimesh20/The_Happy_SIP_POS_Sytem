import { useState } from "react";
import { FOOD_ICONS } from "./seed";
import {
  activateProduct,
  createCategoryDraft,
  createProductDraft,
  deactivateProduct,
  deleteCategory,
  deleteProduct,
  deleteQuickOrder,
  moveSort,
  productHasHistory,
  sortedCategories,
  toggleSoldOut,
  upsertCategory,
  upsertProduct,
  upsertQuickOrder,
  isMomoProduct,
} from "./pos";
import { newId, rupees } from "./format";
import { setPosState, usePosState } from "./store";
import { Confirm, Drawer } from "./widgets";
import type { AdminTab, Category, Product, QuickOrder } from "./types";

export function MenuScreen({ onFlash }: { onFlash: (message: string) => void }) {
  const state = usePosState();
  const [tab, setTab] = useState<AdminTab>("products");
  const [editing, setEditing] = useState<Product | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingCombo, setEditingCombo] = useState<QuickOrder | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null);

  return (
    <main className="screen panel">
      <h1>Menu</h1>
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
            className="primary sticky-cta"
            type="button"
            onClick={() => {
              setIsNew(true);
              setEditing(
                createProductDraft(state, {
                  name: "",
                  price: 0,
                  categoryId: sortedCategories(state)[0]?.id ?? "",
                }),
              );
            }}
          >
            Add product
          </button>
          {state.products
            .slice()
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((product) => {
              const used = productHasHistory(state, product.id);
              const category = sortedCategories(state).find(
                (c) => c.id === product.categoryId,
              );
              return (
                <article className="card menu-card" key={product.id}>
                  <div className="menu-card-top">
                    <span className="icon">{product.icon}</span>
                    <div>
                      <strong>{product.name}</strong>
                      <div className="muted">
                        {isMomoProduct(product)
                          ? `Full ${rupees(product.price)} · Half ${rupees(product.halfPrice)} · Category: ${category?.name ?? "—"}`
                          : `${rupees(product.price)} · Category: ${category?.name ?? "—"}`}
                      </div>
                      <div className={`status ${product.active ? "" : "off"}`}>
                        Status:{" "}
                        {!product.active
                          ? "Deactivated"
                          : product.soldOut
                            ? "Sold out"
                            : "Available"}
                      </div>
                    </div>
                  </div>
                  <div className="row-actions">
                    <button className="secondary" type="button" onClick={() => {
                      setIsNew(false);
                      setEditing(product);
                    }}>
                      Edit
                    </button>
                    <button
                      className={`chip ${product.soldOut ? "on" : ""}`}
                      type="button"
                      onClick={() => setPosState(toggleSoldOut(state, product.id))}
                    >
                      {product.soldOut ? "Mark available" : "Sold out"}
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
                    {product.active ? (
                      used ? (
                        <button
                          className="danger"
                          type="button"
                          onClick={() => {
                            setPosState(deactivateProduct(state, product.id));
                            onFlash("Product deactivated");
                          }}
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          className="danger"
                          type="button"
                          onClick={() => setPendingDelete(product)}
                        >
                          Delete
                        </button>
                      )
                    ) : (
                      <button
                        className="secondary"
                        type="button"
                        onClick={() => {
                          setPosState(activateProduct(state, product.id));
                          onFlash("Product activated");
                        }}
                      >
                        Activate
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
        </>
      ) : null}

      {tab === "categories" ? (
        <>
          <button
            className="primary sticky-cta"
            type="button"
            onClick={() => setEditingCategory(createCategoryDraft(state, ""))}
          >
            Add category
          </button>
          {sortedCategories(state).map((category) => (
            <article className="card" key={category.id}>
              <strong>{category.name}</strong>
              <div className="row-actions">
                <button className="secondary" type="button" onClick={() => setEditingCategory(category)}>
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
            className="primary sticky-cta"
            type="button"
            onClick={() =>
              setEditingCombo({
                id: newId(),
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
                <button className="secondary" type="button" onClick={() => setEditingCombo(combo)}>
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
          isNew={isNew}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            onFlash(message);
          }}
        />
      ) : null}
      {editingCategory ? (
        <CategoryEditor
          category={editingCategory}
          onClose={() => setEditingCategory(null)}
          onSaved={() => {
            setEditingCategory(null);
            onFlash("Category saved");
          }}
        />
      ) : null}
      {editingCombo ? (
        <ComboEditor
          combo={editingCombo}
          onClose={() => setEditingCombo(null)}
          onSaved={() => {
            setEditingCombo(null);
            onFlash("Quick order saved");
          }}
        />
      ) : null}
      {pendingDelete ? (
        <Confirm
          title={`Delete ${pendingDelete.name}?`}
          confirmLabel="Delete"
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            const result = deleteProduct(state, pendingDelete.id);
            setPosState(result.state);
            setPendingDelete(null);
            onFlash(result.deleted ? "Product deleted" : "Product has sales — deactivate instead");
          }}
        />
      ) : null}
    </main>
  );
}

function ProductEditor({
  product,
  isNew,
  onClose,
  onSaved,
}: {
  product: Product;
  isNew: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const state = usePosState();
  const [draft, setDraft] = useState(product);

  function readImage(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      setDraft((prev) => ({ ...prev, imageUrl: String(reader.result || "") }));
    };
    reader.readAsDataURL(file);
  }

  return (
    <Drawer title={isNew ? "Add new product" : "Edit product"} onClose={onClose}>
      <label className="field">
        <span>Product name</span>
        <input
          autoFocus
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          placeholder="Chicken Momos"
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
        <span>{draft.productType === "momo" ? "Full price" : "Price"}</span>
        <input
          inputMode="numeric"
          value={draft.price ? String(draft.price) : ""}
          onChange={(e) =>
            setDraft({ ...draft, price: Number(e.target.value.replace(/[^\d]/g, "")) || 0 })
          }
          placeholder="150"
        />
      </label>
      <label className="toggle">
        <input
          type="checkbox"
          checked={draft.productType === "momo"}
          onChange={(e) =>
            setDraft({
              ...draft,
              productType: e.target.checked ? "momo" : "single",
              halfPrice: e.target.checked ? draft.halfPrice : 0,
            })
          }
        />
        <span>Momo portions (Full and Half share one stock)</span>
      </label>
      {draft.productType === "momo" ? (
        <label className="field">
          <span>Half price</span>
          <input
            inputMode="numeric"
            value={draft.halfPrice ? String(draft.halfPrice) : ""}
            onChange={(e) =>
              setDraft({
                ...draft,
                halfPrice: Number(e.target.value.replace(/[^\d]/g, "")) || 0,
              })
            }
            placeholder="70"
          />
        </label>
      ) : null}
      <label className="field">
        <span>Image</span>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) readImage(file);
          }}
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
      <label className="toggle">
        <input
          type="checkbox"
          checked={draft.trackStock}
          onChange={(e) => setDraft({ ...draft, trackStock: e.target.checked })}
        />
        <span>Track daily stock</span>
      </label>
      {draft.trackStock && draft.productType === "momo" ? (
        <p className="muted">
          Opening stock is entered as Full portions. Half sales use 0.5 of that inventory.
        </p>
      ) : null}
      <label className="toggle">
        <input
          type="checkbox"
          checked={draft.active && !draft.soldOut}
          onChange={(e) =>
            setDraft({
              ...draft,
              active: true,
              soldOut: !e.target.checked,
            })
          }
        />
        <span>{draft.soldOut ? "Unavailable" : "Available"}</span>
      </label>
      <div className="row-actions sticky-form-actions">
        <button className="chip" type="button" onClick={onClose}>
          Cancel
        </button>
        <button
          className="primary"
          type="button"
          onClick={() => {
            if (!draft.name.trim() || draft.price <= 0) return;
            if (draft.productType === "momo" && draft.halfPrice <= 0) return;
            setPosState(upsertProduct(state, { ...draft, name: draft.name.trim() }));
            onSaved(isNew ? "✓ Product added successfully" : "✓ Product updated");
          }}
        >
          {isNew ? "Save product" : "Save changes"}
        </button>
      </div>
    </Drawer>
  );
}

function CategoryEditor({
  category,
  onClose,
  onSaved,
}: {
  category: Category;
  onClose: () => void;
  onSaved: () => void;
}) {
  const state = usePosState();
  const [name, setName] = useState(category.name);

  return (
    <Drawer title={category.name ? "Rename category" : "Add category"} onClose={onClose}>
      <label className="field">
        <span>Category name</span>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="row-actions sticky-form-actions">
        <button className="chip" type="button" onClick={onClose}>
          Cancel
        </button>
        <button
          className="primary"
          type="button"
          onClick={() => {
            if (!name.trim()) return;
            setPosState(upsertCategory(state, { ...category, name: name.trim() }));
            onSaved();
          }}
        >
          Save
        </button>
      </div>
    </Drawer>
  );
}

function ComboEditor({
  combo,
  onClose,
  onSaved,
}: {
  combo: QuickOrder;
  onClose: () => void;
  onSaved: () => void;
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
    <Drawer title="Quick order" onClose={onClose}>
      <label className="field">
        <span>Quick order name</span>
        <input
          autoFocus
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
      <label className="toggle">
        <input
          type="checkbox"
          checked={draft.enabled}
          onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
        />
        <span>Show on POS</span>
      </label>
      <div className="row-actions sticky-form-actions">
        <button className="chip" type="button" onClick={onClose}>
          Cancel
        </button>
        <button
          className="primary"
          type="button"
          onClick={() => {
            if (!draft.name.trim() || draft.items.length === 0) return;
            setPosState(upsertQuickOrder(state, { ...draft, name: draft.name.trim() }));
            onSaved();
          }}
        >
          Save
        </button>
      </div>
    </Drawer>
  );
}
