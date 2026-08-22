import { useState } from "react";
import { setPosState, usePosState } from "./store";
import { writeRole } from "./session";

export function SettingsScreen({
  onLogout,
  onFlash,
}: {
  onLogout: () => void;
  onFlash: (message: string) => void;
}) {
  const state = usePosState();
  const [shopName, setShopName] = useState(state.shopName);
  const [adminPin, setAdminPin] = useState(state.settings.adminPin);
  const [staffPin, setStaffPin] = useState(state.settings.staffPin);

  return (
    <main className="screen panel">
      <h1>Settings</h1>
      <section className="card">
        <label className="field">
          <span>Shop name</span>
          <input value={shopName} onChange={(e) => setShopName(e.target.value)} />
        </label>
        <label className="field">
          <span>Admin PIN</span>
          <input
            inputMode="numeric"
            value={adminPin}
            onChange={(e) => setAdminPin(e.target.value.replace(/[^\d]/g, "").slice(0, 6))}
          />
        </label>
        <label className="field">
          <span>Staff PIN (blank = no PIN)</span>
          <input
            inputMode="numeric"
            value={staffPin}
            onChange={(e) => setStaffPin(e.target.value.replace(/[^\d]/g, "").slice(0, 6))}
          />
        </label>
        <button
          className="primary"
          type="button"
          onClick={() => {
            setPosState({
              ...state,
              shopName: shopName.trim() || "Happy Sip",
              settings: { adminPin: adminPin || "1234", staffPin },
            });
            onFlash("✓ Settings saved");
          }}
        >
          Save settings
        </button>
      </section>
      <button
        className="danger"
        type="button"
        onClick={() => {
          writeRole(null);
          onLogout();
        }}
      >
        Log out
      </button>
    </main>
  );
}
