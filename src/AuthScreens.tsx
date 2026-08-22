import { useEffect, useState } from "react";
import { checkPin } from "./pos";
import { usePosState } from "./store";
import { markSplashSeen, writeRole } from "./session";
import type { Role } from "./types";

export function Splash({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(() => {
      markSplashSeen();
      onDone();
    }, 1100);
    return () => window.clearTimeout(id);
    // Splash should play once even if the parent re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="splash">
      <div className="splash-mark">HS</div>
      <h1>HAPPY SIP</h1>
      <p>Fresh. Fast. Happy.</p>
    </div>
  );
}

export function LoginScreen({ onLogin }: { onLogin: (role: Role) => void }) {
  const state = usePosState();
  const [role, setRole] = useState<Role | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  function enter(next: Role) {
    const needed = next === "admin" ? state.settings.adminPin : state.settings.staffPin;
    if (!needed) {
      writeRole(next);
      onLogin(next);
      return;
    }
    setRole(next);
    setPin("");
    setError("");
  }

  function submit() {
    if (!role) return;
    if (!checkPin(state, role, pin)) {
      setError("Wrong PIN");
      return;
    }
    writeRole(role);
    onLogin(role);
  }

  return (
    <main className="screen panel login">
      <div className="splash-mark small">HS</div>
      <h1>Happy Sip</h1>
      <p className="muted">Choose how you are using the counter today.</p>
      <button className="primary" type="button" onClick={() => enter("staff")}>
        Staff — POS
      </button>
      <button className="secondary" type="button" onClick={() => enter("admin")}>
        Admin
      </button>
      {role ? (
        <section className="card">
          <label className="field">
            <span>{role === "admin" ? "Admin PIN" : "Staff PIN"}</span>
            <input
              autoFocus
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/[^\d]/g, "").slice(0, 6))}
              onKeyDown={(e) => {
                if (e.key === "Enter") submit();
              }}
            />
          </label>
          {error ? <p className="error">{error}</p> : null}
          <button className="primary" type="button" onClick={submit}>
            Continue
          </button>
        </section>
      ) : null}
      <p className="muted">Default admin PIN is 1234. Staff has no PIN until you set one.</p>
    </main>
  );
}
