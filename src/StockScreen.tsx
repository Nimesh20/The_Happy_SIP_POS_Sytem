import { useState } from "react";
import {
  addPreparedStock,
  isMomoProduct,
  preparedQty,
  remainingStock,
  setOpeningStock,
  soldPortionCounts,
  soldUnitsToday,
  stockBook,
  variantLines,
} from "./pos";
import {
  formatFullEquivalent,
  formatPortionCounts,
  rupees,
  todayKey,
} from "./format";
import { setPosState, usePosState } from "./store";
import { Empty } from "./widgets";

export function StockScreen({ onFlash }: { onFlash: (message: string) => void }) {
  const state = usePosState();
  const tracked = state.products.filter((p) => p.active && p.trackStock);
  const dateKey = todayKey();
  const book = stockBook(state, dateKey);

  return (
    <main className="screen panel">
      <h1>Today&apos;s stock</h1>
      <p className="muted">
        Enter the full portions received today. Momos share one inventory: Full uses 1.0 and Half
        uses 0.5. Stock only drops after a completed order.
      </p>
      {tracked.length === 0 ? (
        <Empty
          icon="📦"
          title="No tracked products"
          body="Turn on Track daily stock when adding or editing a product in Menu."
        />
      ) : (
        tracked.map((product) => {
          const momo = isMomoProduct(product);
          const soldUnits = soldUnitsToday(state, product.id);
          const counts = soldPortionCounts(state, product.id);
          const prepared = preparedQty(state, product.id);
          const left = remainingStock(state, product.id);
          const remaining = left ?? Math.max(0, prepared - soldUnits);
          const line = book?.lines.find((l) => l.productId === product.id);
          const opening = line?.opening ?? 0;
          const added = line?.added ?? 0;
          const soldLabel = momo
            ? formatPortionCounts(counts.full, counts.half)
            : String(counts.single || soldUnits);
          const openingLabel = momo ? (opening ? `${opening} Full` : "0 Full") : String(opening);
          const remainingLabel = momo
            ? formatFullEquivalent(remaining)
            : String(remaining);
          return (
            <article className="card" key={product.id}>
              <strong>
                {product.icon} {product.name}
              </strong>
              <div className="muted">{rupees(product.price)}</div>
              <div className="stats stock-stats">
                <div className="stat">
                  <span>Opening</span>
                  <b>{openingLabel}</b>
                </div>
                <div className="stat">
                  <span>Sold</span>
                  <b>{soldLabel}</b>
                </div>
                <div className="stat">
                  <span>Remaining</span>
                  <b>{remainingLabel}</b>
                </div>
              </div>
              {variantLines(product).map((variant) => (
                <StockRow
                  key={variant.id || "default"}
                  label={variant.name}
                  opening={opening}
                  added={added}
                  onOpening={(value) => {
                    setPosState((prev) => setOpeningStock(prev, product.id, value));
                    onFlash("✓ Stock updated");
                  }}
                  onAdd={(qty) => {
                    setPosState((prev) => addPreparedStock(prev, product.id, qty));
                    onFlash("✓ Stock updated");
                  }}
                />
              ))}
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
