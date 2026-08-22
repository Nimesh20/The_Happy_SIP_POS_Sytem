import type { Role, Screen } from "./types";
import { ADMIN_SCREENS, STAFF_SCREENS } from "./types";

const ROLE_KEY = "happy-sip-role";
const SPLASH_KEY = "happy-sip-splash-seen";

export function readRole(): Role | null {
  try {
    const value = sessionStorage.getItem(ROLE_KEY);
    return value === "admin" || value === "staff" ? value : null;
  } catch {
    return null;
  }
}

export function writeRole(role: Role | null): void {
  try {
    if (role) sessionStorage.setItem(ROLE_KEY, role);
    else sessionStorage.removeItem(ROLE_KEY);
  } catch {
    /* ignore */
  }
}

export function splashAlreadySeen(): boolean {
  try {
    return sessionStorage.getItem(SPLASH_KEY) === "1";
  } catch {
    return false;
  }
}

export function markSplashSeen(): void {
  try {
    sessionStorage.setItem(SPLASH_KEY, "1");
  } catch {
    /* ignore */
  }
}

export function canOpenScreen(role: Role, screen: Screen): boolean {
  return (role === "admin" ? ADMIN_SCREENS : STAFF_SCREENS).includes(screen);
}
