import { useEffect, useState } from "react";
import { BrandLogo } from "./BrandLogo";
import { checkPin } from "./pos";
import { usePosState } from "./store";
import { markSplashSeen, writeRole } from "./session";
import type { Role } from "./types";

export function Splash({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(() => {
      markSplashSeen();
      onDone();
    }, 900);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="splash">
      <BrandLogo size={168} className="splash-logo" />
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
    <main className="screen panel login enter">
      <BrandLogo size={148} className="login-logo" />
      <h1>Happy Sip</h1>
      <p className="muted tagline">Café &amp; good vibes</p>
      <button className="primary" type="button" onClick={() => enter("staff")}>
        Staff — POS
      </button>
      <button className="secondary" type="button" onClick={() => enter("admin")}>
        Admin
      </button>
      {role ? (
        <section className="card">
          <label className="field">
            <span>Enter PIN</span>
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
    </main>
  );
}
