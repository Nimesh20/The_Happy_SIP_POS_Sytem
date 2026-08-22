import { useState } from "react";
import { orderLabel, rupees } from "./format";
import { todaysOrders } from "./pos";
import { usePosState } from "./store";
import { Empty } from "./widgets";
import type { Screen } from "./types";

export function OrdersScreen({ onGo }: { onGo: (screen: Screen) => void }) {
  const state = usePosState();
  const orders = todaysOrders(state).slice().reverse();
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <main className="screen panel">
      <h1>Orders</h1>
      {orders.length === 0 ? (
        <Empty
          icon="📋"
          title="No orders today"
          body="Completed orders will appear here with the original item names and prices."
          action={
            <button className="primary" type="button" onClick={() => onGo("pos")}>
              Start new order
            </button>
          }
        />
      ) : (
        orders.map((order) => {
          const open = openId === order.id;
          const time = new Date(order.createdAt).toLocaleTimeString("en-IN", {
            hour: "numeric",
            minute: "2-digit",
          });
          return (
            <article className="card" key={order.id}>
              <div className="list-row">
                <strong>Order {orderLabel(order.orderNumber)}</strong>
                <span>{order.payment}</span>
              </div>
              <div className="muted">
                {time} · {order.itemCount} items · {rupees(order.total)}
              </div>
              {open
                ? order.items.map((line) => (
                    <div className="list-row" key={`${order.id}-${line.productId}-${line.portionId}`}>
                      <span>
                        {line.icon} {line.portionName ? `${line.name} — ${line.portionName}` : line.name}{" "}
                        × {line.qty}
                      </span>
                      <span>{rupees(line.price * line.qty)}</span>
                    </div>
                  ))
                : null}
              <button
                className="secondary"
                type="button"
                onClick={() => setOpenId(open ? null : order.id)}
              >
                {open ? "Hide" : "View"}
              </button>
            </article>
          );
        })
      )}
    </main>
  );
}
