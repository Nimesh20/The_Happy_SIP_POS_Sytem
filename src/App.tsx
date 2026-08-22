import { useMemo, useState } from "react";
import { BrandLogo } from "./BrandLogo";
import { DashboardScreen } from "./DashboardScreen";
import { ExpenseScreen } from "./ExpenseScreen";
import { LoginScreen, Splash } from "./AuthScreens";
import { MenuScreen } from "./MenuScreen";
import { OrdersScreen } from "./OrdersScreen";
import { PosScreen } from "./PosScreen";
import { SettingsScreen } from "./SettingsScreen";
import { StockScreen } from "./StockScreen";
import { buildEod, completeOrder } from "./pos";
import { rupees } from "./format";
import { canOpenScreen, readRole, splashAlreadySeen, writeRole } from "./session";
import { setPosState, usePosState } from "./store";
import type { PaymentMethod, Role, Screen } from "./types";

function navItems(role: Role): Array<{ id: Screen; label: string; icon: string }> {
  if (role === "staff") {
    return [
      { id: "pos", label: "POS", icon: "🛒" },
      { id: "stock", label: "Stock", icon: "📦" },
      { id: "orders", label: "Orders", icon: "📋" },
      { id: "dashboard", label: "Today", icon: "📊" },
    ];
  }
  return [
    { id: "pos", label: "POS", icon: "🛒" },
    { id: "stock", label: "Stock", icon: "📦" },
    { id: "dashboard", label: "Dashboard", icon: "📊" },
    { id: "orders", label: "Orders", icon: "📋" },
    { id: "expenses", label: "Expenses", icon: "💰" },
    { id: "menu", label: "Menu", icon: "🍔" },
    { id: "settings", label: "Settings", icon: "⚙️" },
  ];
}

export function App() {
  const state = usePosState();
  const [showSplash, setShowSplash] = useState(() => !splashAlreadySeen());
  const [role, setRole] = useState<Role | null>(() => readRole());
  const [screen, setScreen] = useState<Screen>("pos");
  const [toast, setToast] = useState("");
  const eod = useMemo(() => buildEod(state), [state]);

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 1600);
  }

  function go(next: Screen) {
    if (!role || !canOpenScreen(role, next)) return;
    setScreen(next);
  }

  function pay(method: PaymentMethod) {
    const result = completeOrder(state, method);
    if (!result.order) return;
    setPosState(result.state);
    flash(`✓ Order #${String(result.order.orderNumber).padStart(3, "0")} Saved`);
  }

  if (showSplash) {
    return <Splash onDone={() => setShowSplash(false)} />;
  }

  if (!role) {
    return <LoginScreen onLogin={(next) => {
      setRole(next);
      setScreen("pos");
    }} />;
  }

  const items = navItems(role);

  return (
    <div className="app shell">
      <aside className="sidebar">
        <div className="brand side">
          <BrandLogo size={56} />
          <b>{state.shopName.toUpperCase()}</b>
          <span>{role === "admin" ? "Admin" : "Staff"}</span>
        </div>
        {items.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${screen === item.id ? "on" : ""}`}
            type="button"
            onClick={() => go(item.id)}
          >
            <span>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="brand">
            <BrandLogo size={40} />
            <div>
              <b>{state.shopName.toUpperCase()}</b>
              <span>{screen === "pos" ? "Counter POS" : screen}</span>
            </div>
          </div>
          <button className="today-chip" onClick={() => go("dashboard")} type="button">
            <small>Today</small>
            <strong>{rupees(eod.totalSales)}</strong>
            <em>{eod.orderCount} orders</em>
          </button>
        </header>

        {toast ? <div className="toast">{toast}</div> : null}

        {screen === "pos" ? (
          <PosScreen onPay={pay} onFlash={flash} />
        ) : screen === "dashboard" ? (
          <DashboardScreen role={role} onGo={go} onFlash={flash} />
        ) : screen === "stock" ? (
          <StockScreen onFlash={flash} />
        ) : screen === "orders" ? (
          <OrdersScreen onGo={go} />
        ) : screen === "expenses" ? (
          <ExpenseScreen onFlash={flash} />
        ) : screen === "menu" ? (
          <MenuScreen onFlash={flash} />
        ) : (
          <SettingsScreen
            onFlash={flash}
            onLogout={() => {
              writeRole(null);
              setRole(null);
            }}
          />
        )}
      </div>

      <nav className="bottom-nav">
        {items.map((item) => (
          <button
            key={item.id}
            className={screen === item.id ? "on" : ""}
            type="button"
            onClick={() => go(item.id)}
          >
            <span>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
