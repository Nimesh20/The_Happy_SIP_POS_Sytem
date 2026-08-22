import { useEffect, useMemo, useState } from "react";
import { BrandLogo } from "./BrandLogo";
import { DashboardScreen } from "./DashboardScreen";
import { ExpenseScreen } from "./ExpenseScreen";
import { LoginScreen, Splash } from "./AuthScreens";
import { MenuScreen } from "./MenuScreen";
import { OrdersScreen } from "./OrdersScreen";
import { PosScreen } from "./PosScreen";
import { SettingsScreen } from "./SettingsScreen";
import { StockScreen } from "./StockScreen";
import { NAV_ICONS } from "./navIcons";
import { buildEod, completeOrder } from "./pos";
import { rupees } from "./format";
import { canOpenScreen, readRole, splashAlreadySeen, writeRole } from "./session";
import { setPosState, usePosState } from "./store";
import { Confirm } from "./widgets";
import type { PaymentMethod, Role, Screen } from "./types";

function navItems(role: Role): Array<{ id: Screen; label: string }> {
  if (role === "staff") {
    return [
      { id: "pos", label: "POS" },
      { id: "stock", label: "Stock" },
      { id: "orders", label: "Orders" },
      { id: "dashboard", label: "Today" },
    ];
  }
  return [
    { id: "pos", label: "POS" },
    { id: "stock", label: "Stock" },
    { id: "orders", label: "Orders" },
    { id: "dashboard", label: "Today" },
    { id: "expenses", label: "Expenses" },
    { id: "menu", label: "Menu" },
    { id: "settings", label: "Settings" },
  ];
}

const MOBILE_PRIMARY: Screen[] = ["pos", "stock", "dashboard", "orders"];

export function App() {
  const state = usePosState();
  const [showSplash, setShowSplash] = useState(() => !splashAlreadySeen());
  const [role, setRole] = useState<Role | null>(() => readRole());
  const [screen, setScreen] = useState<Screen>("pos");
  const [toast, setToast] = useState("");
  const [confirmOut, setConfirmOut] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const eod = useMemo(() => buildEod(state), [state]);

  useEffect(() => {
    function lockOut() {
      if (!readRole()) {
        setRole(null);
        window.history.pushState({ hs: "login" }, "", window.location.pathname);
      }
    }
    window.addEventListener("popstate", lockOut);
    window.addEventListener("pageshow", lockOut);
    return () => {
      window.removeEventListener("popstate", lockOut);
      window.removeEventListener("pageshow", lockOut);
    };
  }, []);

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 1400);
  }

  function go(next: Screen) {
    if (!role || !canOpenScreen(role, next)) return;
    setMoreOpen(false);
    setScreen(next);
  }

  function login(next: Role) {
    writeRole(next);
    window.history.pushState({ hs: "app" }, "", window.location.pathname);
    setRole(next);
    setScreen("pos");
  }

  function logout() {
    writeRole(null);
    setConfirmOut(false);
    setMoreOpen(false);
    setScreen("pos");
    setRole(null);
    window.history.pushState({ hs: "login" }, "", window.location.pathname);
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
    return <LoginScreen onLogin={login} />;
  }

  const items = navItems(role);
  const extra = items.filter((item) => !MOBILE_PRIMARY.includes(item.id));
  const mobileMoreActive = extra.some((item) => item.id === screen);

  return (
    <div className="app shell">
      <aside className="sidebar">
        <div className="brand side">
          <BrandLogo size={52} />
          <b>{state.shopName.toUpperCase()}</b>
          <span>{role === "admin" ? "Admin" : "Staff"}</span>
        </div>
        <nav className="sidebar-nav">
          {items.map((item) => {
            const Icon = NAV_ICONS[item.id];
            return (
              <button
                key={item.id}
                className={`nav-item ${screen === item.id ? "on" : ""}`}
                type="button"
                onClick={() => go(item.id)}
              >
                <Icon size={18} strokeWidth={2.2} />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-foot">
          <div className="nav-item account">
            <NAV_ICONS.account size={18} strokeWidth={2.2} />
            {role === "admin" ? "Admin" : "Staff"}
          </div>
          <button className="nav-item logout" type="button" onClick={() => setConfirmOut(true)}>
            <NAV_ICONS.logout size={18} strokeWidth={2.2} />
            Logout
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="brand">
            <BrandLogo size={36} />
            <div>
              <b>{state.shopName}</b>
              <span className="screen-label">
                {screen === "pos" ? "Counter POS" : items.find((i) => i.id === screen)?.label}
              </span>
            </div>
          </div>
          <button className="today-chip" onClick={() => go("dashboard")} type="button">
            <small>Today</small>
            <strong>{rupees(eod.totalSales)}</strong>
            <em>{eod.orderCount} orders</em>
          </button>
          <button
            className="icon-btn header-account"
            type="button"
            aria-label="Account"
            onClick={() => setMoreOpen(true)}
          >
            <NAV_ICONS.account size={20} />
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
          <SettingsScreen onFlash={flash} onLogout={() => setConfirmOut(true)} />
        )}
      </div>

      <nav className="bottom-nav">
        {MOBILE_PRIMARY.map((id) => {
          const item = items.find((row) => row.id === id);
          if (!item) return null;
          const Icon = NAV_ICONS[id];
          return (
            <button
              key={id}
              className={screen === id ? "on" : ""}
              type="button"
              onClick={() => go(id)}
            >
              <Icon size={18} strokeWidth={2.2} />
              {item.label}
            </button>
          );
        })}
        <button
          className={moreOpen || mobileMoreActive ? "on" : ""}
          type="button"
          onClick={() => setMoreOpen((open) => !open)}
        >
          <NAV_ICONS.more size={18} strokeWidth={2.2} />
          More
        </button>
      </nav>

      {moreOpen ? (
        <div className="more-sheet">
          <div className="more-card">
            <div className="nav-item account">
              <NAV_ICONS.account size={18} />
              {role === "admin" ? "Admin" : "Staff"}
            </div>
            {extra.map((item) => {
              const Icon = NAV_ICONS[item.id];
              return (
                <button
                  key={item.id}
                  className={`nav-item ${screen === item.id ? "on" : ""}`}
                  type="button"
                  onClick={() => go(item.id)}
                >
                  <Icon size={18} />
                  {item.label}
                </button>
              );
            })}
            <button className="nav-item logout" type="button" onClick={() => setConfirmOut(true)}>
              <NAV_ICONS.logout size={18} />
              Logout
            </button>
          </div>
        </div>
      ) : null}

      {confirmOut ? (
        <Confirm
          title="Log out?"
          body="Orders, stock and expenses stay saved on this device."
          confirmLabel="Logout"
          onCancel={() => setConfirmOut(false)}
          onConfirm={logout}
        />
      ) : null}
    </div>
  );
}
