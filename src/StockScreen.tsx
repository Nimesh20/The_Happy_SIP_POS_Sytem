import { useState } from "react";
import {
  addPreparedStock,
  preparedQty,
  remainingStock,
  setOpeningStock,
  soldQtyToday,
  stockBook,
  variantLines,
} from "./pos";
import { rupees, todayKey } from "./format";
import { setPosState, usePosState } from "./store";
import { Empty } from "./widgets";

export function StockScreen({ onFlash }: { onFlash: (message: string) => void }) {
  const state = usePosState();
  const tracked = state.products.filter((p) => p.active && p.trackStock);
  const dateKey = todayKey();
  const book = stockBook(state, dateKey);

  return (
    <main className="screen panel">
      <h1>Stock</h1>
      <p className="muted">
        Daily prepared food is separate from expenses. Buying chicken is an expense; preparing
        momos is stock.
      </p>
      {tracked.length === 0 ? (
        <Empty
          icon="📦"
          title="No tracked products"
          body="Turn on Track daily stock when adding or editing a product in Menu."
        />
      ) : (
        tracked.map((product) => {
          const sold = soldQtyToday(state, product.id);
          const prepared = preparedQty(state, product.id);
          const left = remainingStock(state, product.id);
          return (
            <article className="card" key={product.id}>
              <strong>
                {product.icon} {product.name}
              </strong>
              <div className="muted">{rupees(product.price)}</div>
              <div className="stats stock-stats">
                <div className="stat">
                  <span>Opening</span>
                  <b>
                    {variantLines(product).reduce((sum, variant) => {
                      const line = book?.lines.find(
                        (l) => l.productId === product.id && l.variantId === variant.id,
                      );
                      return sum + (line?.opening ?? 0);
                    }, 0)}
                  </b>
                </div>
                <div className="stat">
                  <span>Added</span>
                  <b>
                    {variantLines(product).reduce((sum, variant) => {
                      const line = book?.lines.find(
                        (l) => l.productId === product.id && l.variantId === variant.id,
                      );
                      return sum + (line?.added ?? 0);
                    }, 0)}
                  </b>
                </div>
                <div className="stat">
                  <span>Sold</span>
                  <b>{sold}</b>
                </div>
                <div className="stat">
                  <span>Remaining</span>
                  <b>{left ?? Math.max(0, prepared - sold)}</b>
                </div>
              </div>
              {variantLines(product).map((variant) => {
                const line = book?.lines.find(
                  (l) => l.productId === product.id && l.variantId === variant.id,
                );
                return (
                  <StockRow
                    key={variant.id || "default"}
                    label={variant.name}
                    opening={line?.opening ?? 0}
                    added={line?.added ?? 0}
                    onOpening={(value) => {
                      setPosState((prev) => setOpeningStock(prev, product.id, variant.id, value));
                      onFlash("✓ Stock updated");
                    }}
                    onAdd={(qty) => {
                      setPosState((prev) => addPreparedStock(prev, product.id, variant.id, qty));
                      onFlash("✓ Stock updated");
                    }}
                  />
                );
              })}
            </article>
          );
        })
      )}
    </main>
  );
}

function StockRow({
  label,
  opening,
  added,
  onOpening,
  onAdd,
}: {
  label: string;
  opening: number;
  added: number;
  onOpening: (value: number) => void;
  onAdd: (qty: number) => void;
}) {
  const [open, setOpen] = useState(String(opening || ""));
  const [extra, setExtra] = useState("");

  return (
    <div className="stock-row">
      <strong>{label}</strong>
      <div className="muted">Opening {opening} · Added {added}</div>
      <div className="search-row" style={{ padding: "8px 0 0" }}>
        <input
          inputMode="numeric"
          value={open}
          placeholder="Opening"
          onChange={(e) => setOpen(e.target.value.replace(/[^\d]/g, ""))}
        />
        <button className="chip" type="button" onClick={() => onOpening(Number(open) || 0)}>
          Set opening
        </button>
      </div>
      <div className="row-actions">
        <button className="secondary" type="button" onClick={() => onAdd(5)}>
          +5
        </button>
        <button className="secondary" type="button" onClick={() => onAdd(10)}>
          +10
        </button>
        <input
          className="mini-input"
          inputMode="numeric"
          value={extra}
          placeholder="+ qty"
          onChange={(e) => setExtra(e.target.value.replace(/[^\d]/g, ""))}
        />
        <button
          className="chip"
          type="button"
          onClick={() => {
            onAdd(Number(extra) || 0);
            setExtra("");
          }}
        >
          Add
        </button>
      </div>
    </div>
  );
}
