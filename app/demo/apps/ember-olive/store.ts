"use client";

import { useSyncExternalStore } from "react";
import { createDemoStore } from "../../_shared/demo-store";
import { buildSeed } from "./seed";
import type { State } from "./types";

export const store = createDemoStore<State>({
  id: "ember-olive",
  version: 1,
  seed: () => buildSeed(Date.now()),
});

/** Apply a pure logic function to the shared state. Call from event handlers only (reads the clock). */
export function update(fn: (state: State, now: number) => State): void {
  store.set((s) => fn(s, Date.now()));
}

/** Run a logic function that can fail; commit the state only when it succeeded. Returns its result. */
export function commit<R extends { state: State }>(fn: (state: State, now: number) => R, ok: (r: R) => boolean): R {
  const result = fn(store.get(), Date.now());
  if (ok(result)) store.set(() => result.state);
  return result;
}

/** Run a logic function that returns `{ state, error? }`. Commits on success and returns the error text ("" when fine). */
export function act(fn: (state: State, now: number) => { state: State; error?: string }): string {
  const result = fn(store.get(), Date.now());
  if (!result.error) store.set(() => result.state);
  return result.error ?? "";
}

/* ---- ephemeral UI state (not saved): which screen, which drawer is open ----------------------- */

export type CustomerTab = "home" | "menu" | "reserve" | "track" | "checkout" | "confirmed";
export type AdminTab = "tonight" | "orders" | "kitchen" | "tables" | "menu" | "inventory" | "roster" | "analytics";

export interface Ui {
  tab: CustomerTab;
  orderId: string | null;
  cartOpen: boolean;
  dishId: string | null;
  editLineId: string | null;
  mode: "pickup" | "delivery";
  promo: string;
  adminTab: AdminTab;
  adminOrderId: string | null;
}

const initial: Ui = { tab: "home", orderId: null, cartOpen: false, dishId: null, editLineId: null, mode: "pickup", promo: "", adminTab: "tonight", adminOrderId: null };
let ui: Ui = initial;
const listeners = new Set<() => void>();

export function patchUi(change: Partial<Ui>): void {
  ui = { ...ui, ...change };
  listeners.forEach((l) => l());
}

export const resetUi = () => patchUi({ ...initial });

export function useUi(): Ui {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => ui,
    () => initial,
  );
}
