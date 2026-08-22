import { useSyncExternalStore } from "react";
import { loadState, saveState } from "./pos";
import type { PosState } from "./types";

let state: PosState = loadState();
const listeners = new Set<() => void>();

function emit() {
  saveState(state);
  for (const listener of listeners) listener();
}

export function getPosState(): PosState {
  return state;
}

export function setPosState(next: PosState | ((prev: PosState) => PosState)): void {
  state = typeof next === "function" ? next(state) : next;
  emit();
}

export function subscribePos(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePosState(): PosState {
  return useSyncExternalStore(subscribePos, getPosState, getPosState);
}

export function resetPosForTests(next = loadState()): void {
  state = next;
  emit();
}
