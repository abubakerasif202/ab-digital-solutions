import { createDemoStore } from "../../_shared/demo-store";
import { seedState } from "./seed";
import type { VantaState } from "./types";

/** One store for the whole demo: the storefront and the dashboard read and write the same state. */
export const store = createDemoStore<VantaState>({ id: "vanta", version: 1, seed: () => seedState(Date.now()) });

/**
 * Run a pure state function against the store and hand back its result. The state only changes when the
 * function reports success, so a rejected action leaves everything untouched.
 */
export function run<R extends { ok: boolean }>(fn: (state: VantaState, now: number) => R & { state?: VantaState }): R {
  let out: R | null = null;
  store.set((state) => {
    const result = fn(state, Date.now());
    out = result;
    return result.ok && result.state ? result.state : state;
  });
  return out as unknown as R;
}

/** Plain state transform with no failure mode (cart edits, wishlist). */
export const patch = (update: (state: VantaState) => VantaState) => store.set(update);

/** Let the demo wait like a real network call would. */
export const latency = (min = 300, max = 800) => new Promise<void>((resolve) => { window.setTimeout(resolve, min + Math.random() * (max - min)); });
