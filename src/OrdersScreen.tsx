import { orderLabel, rupees } from "./format";
import { todaysOrders } from "./pos";
import { usePosState } from "./store";
import { Empty } from "./widgets";
import type { Screen } from "./types";

export function OrdersScreen({ onGo }: { onGo: (screen: Screen) => void }) {
  const state = usePosState();
  const orders = todaysOrders(state).slice().reverse();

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
        orders.map((order) => (
          <article className="card" key={order.id}>
            <div className="list-row">
              <strong>Order {orderLabel(order.orderNumber)}</strong>
              <span>{order.payment}</span>
            </div>
            {order.items.map((line) => (
              <div className="list-row" key={`${order.id}-${line.productId}`}>
                <span>
                  {line.icon} {line.name} × {line.qty}
                </span>
                <span>{rupees(line.price * line.qty)}</span>
              </div>
            ))}
            <div className="list-row">
              <span>Total</span>
              <strong>{rupees(order.total)}</strong>
            </div>
          </article>
        ))
      )}
    </main>
  );
}
