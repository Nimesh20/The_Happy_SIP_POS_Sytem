import { useState } from "react";
import { BrandLogo } from "./BrandLogo";
import { buildEod, closeDay, isMomoProduct } from "./pos";
import { displayDate, displayDateShort, formatFullEquivalent, rupees, todayKey } from "./format";
import { setPosState, usePosState } from "./store";
import { Confirm, Empty } from "./widgets";
import type { Role, Screen } from "./types";

const MEDALS = ["🥇", "🥈", "🥉"];

export function DashboardScreen({
  role,
  onGo,
  onFlash,
}: {
  role: Role;
  onGo: (screen: Screen) => void;
  onFlash: (message: string) => void;
}) {
  const state = usePosState();
  const eod = buildEod(state);
  const [showAll, setShowAll] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const products = showAll ? eod.productSales : eod.productSales.slice(0, 5);
  const cashPct = eod.totalSales ? Math.round((eod.cashSales / eod.totalSales) * 100) : 0;
  const upiPct = eod.totalSales ? 100 - cashPct : 0;

  return (
    <main className="screen panel dashboard">
      <header className="dash-head">
        <BrandLogo size={64} />
        <div>
          <small>Happy Sip · Dashboard</small>
          <h1>Today — {displayDateShort(todayKey())}</h1>
          <p className="muted">{displayDate(eod.dateKey)}</p>
        </div>
      </header>

      <div className="quick-actions">
        <button className="qa" type="button" onClick={() => onGo("pos")}>
          + New order
        </button>
        {role === "admin" ? (
          <button className="qa" type="button" onClick={() => onGo("expenses")}>
            + Add expense
          </button>
        ) : null}
        <button className="qa" type="button" onClick={() => onGo("stock")}>
          📦 View stock
        </button>
        <button className="qa" type="button" onClick={() => document.getElementById("full-report")?.scrollIntoView({ behavior: "smooth" })}>
          📊 Full report
        </button>
      </div>

      <section className="kpi-grid">
        <article className="kpi">
          <span>Today&apos;s sales</span>
          <b>{rupees(eod.totalSales)}</b>
        </article>
        <article className="kpi">
          <span>Orders</span>
          <b>{eod.orderCount}</b>
        </article>
        <article className="kpi">
          <span>Items sold</span>
          <b>{eod.itemCount}</b>
        </article>
        <article className="kpi">
          <span>Expenses</span>
          <b>{rupees(eod.totalExpenses)}</b>
        </article>
        <article className="kpi net">
          <span>Daily net</span>
          <b>{rupees(eod.dailyNet)}</b>
          <em>Net sales after expenses — not accounting profit</em>
        </article>
      </section>

      <section className="card">
        <strong>Payment breakdown</strong>
        <div className="pay-bars">
          <div>
            <div className="list-row">
              <span>Cash</span>
              <span>{rupees(eod.cashSales)}</span>
            </div>
            <div className="bar cash"><i style={{ width: `${cashPct}%` }} /></div>
          </div>
          <div>
            <div className="list-row">
              <span>UPI</span>
              <span>{rupees(eod.upiSales)}</span>
            </div>
            <div className="bar upi"><i style={{ width: `${upiPct}%` }} /></div>
          </div>
        </div>
        <div className="list-row">
          <span>Total</span>
          <span>{rupees(eod.totalSales)}</span>
        </div>
        <div className="list-row">
          <span>Average order</span>
          <span>{rupees(eod.averageOrderValue)}</span>
        </div>
      </section>

      <section className="card">
        <strong>Top selling products</strong>
        {eod.topProducts.length === 0 ? (
          <Empty
            icon="🛒"
            title="No orders today"
            body="Start taking orders to see product sales."
            action={
              <button className="primary" type="button" onClick={() => onGo("pos")}>
                Start new order
              </button>
            }
          />
        ) : (
          products.map((row, index) => (
            <div className="list-row" key={row.productId ?? row.name}>
              <span>
                {MEDALS[index] ?? `${index + 1}.`} {row.name}
                <em className="sub">
                  {" "}
                  {row.fullQty || row.halfQty
                    ? `${row.fullQty ? `Full ${row.fullQty}` : ""}${
                        row.fullQty && row.halfQty ? " · " : ""
                      }${row.halfQty ? `Half ${row.halfQty}` : ""}`
                    : `${row.qty} sold`}
                </em>
              </span>
              <span>{rupees(row.revenue)}</span>
            </div>
          ))
        )}
        {eod.productSales.length > 5 ? (
          <button className="text-btn" type="button" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show top products" : "View all products"}
          </button>
        ) : null}
      </section>

      <section className="card">
        <strong>Today&apos;s expenses</strong>
        {eod.expenses.length === 0 ? (
          <Empty
            icon="💰"
            title="No expenses yet"
            body="Add today's expenses to track your daily net."
            action={
              role === "admin" ? (
                <button className="primary" type="button" onClick={() => onGo("expenses")}>
                  + Add expense
                </button>
              ) : null
            }
          />
        ) : (
          eod.expenses.map((row) => (
            <div className="list-row" key={row.id}>
              <span>
                {row.name}
                <em className="sub"> {row.categoryName}</em>
              </span>
              <span>{rupees(row.amount)}</span>
            </div>
          ))
        )}
        <div className="list-row">
          <span>Total expenses</span>
          <span>{rupees(eod.totalExpenses)}</span>
        </div>
      </section>

      <section className="card" id="full-report">
        <BrandLogo size={72} />
        <small>Happy Sip</small>
        <h2>Daily report</h2>
        <p className="muted">{displayDate(eod.dateKey)}</p>
        <div className="list-row"><span>Orders</span><span>{eod.orderCount}</span></div>
        <div className="list-row"><span>Items sold</span><span>{eod.itemCount}</span></div>
        <div className="list-row"><span>Sales</span><span>{rupees(eod.totalSales)}</span></div>
        <div className="list-row"><span>Cash</span><span>{rupees(eod.cashSales)}</span></div>
        <div className="list-row"><span>UPI</span><span>{rupees(eod.upiSales)}</span></div>
        <strong>Expenses</strong>
        {eod.expenses.map((row) => (
          <div className="list-row" key={`eod-${row.id}`}>
            <span>{row.name}</span>
            <span>{rupees(row.amount)}</span>
          </div>
        ))}
        <div className="list-row"><span>Total expenses</span><span>{rupees(eod.totalExpenses)}</span></div>
        <div className="list-row"><span>Daily net</span><span>{rupees(eod.dailyNet)}</span></div>
        {eod.topProducts.length > 0 ? (
          <>
            <strong>Top products</strong>
            {eod.topProducts.map((row) => (
              <div className="list-row" key={row.name}>
                <span>{row.name}</span>
                <span>{row.qty}</span>
              </div>
            ))}
          </>
        ) : null}
        {eod.productSales.length > 0 ? (
          <>
            <strong>Product sales</strong>
            {eod.productSales.map((row) => (
              <div className="list-row" key={`sale-${row.productId}`}>
                <span>
                  {row.name}
                  <em className="sub">
                    {row.fullQty || row.halfQty
                      ? ` Full ${row.fullQty} · Half ${row.halfQty} · used ${row.inventoryConsumed}`
                      : ` Single ${row.singleQty || row.qty}`}
                  </em>
                </span>
                <span>{rupees(row.revenue)}</span>
              </div>
            ))}
          </>
        ) : null}
        {eod.stockRemaining.length > 0 ? (
          <>
            <strong>Inventory remaining</strong>
            {eod.stockRemaining.map((row) => (
              <div className="list-row" key={row.productId}>
                <span>{row.name}</span>
                <span>
                  {row.productType === "momo" || isMomoProduct(state.products.find((p) => p.id === row.productId))
                    ? formatFullEquivalent(row.remaining)
                    : row.remaining}
                </span>
              </div>
            ))}
          </>
        ) : null}
        {role === "admin" ? (
          <button className="primary" type="button" onClick={() => setConfirmClose(true)}>
            Close day
          </button>
        ) : null}
      </section>

      {confirmClose ? (
        <Confirm
          title="Close day?"
          body="This saves today's snapshot. Orders and expenses stay in history."
          confirmLabel="Close day"
          onCancel={() => setConfirmClose(false)}
          onConfirm={() => {
            const result = closeDay(state);
            setPosState(result.state);
            setConfirmClose(false);
            onFlash("Day snapshot saved");
          }}
        />
      ) : null}
    </main>
  );
}
