import { useSyncExternalStore } from "react";

/**
 * A tiny external store for one demo's data.
 *
 * - Seeded: the first read builds the sample data with `seed()`.
 * - Local: changes are written to this browser's localStorage only (never a server), so each visitor
 *   has their own isolated copy that survives a reload. If storage is blocked the demo keeps working
 *   from memory for the session.
 * - Synchronised: another tab of the same demo (say the customer site in one tab and the admin panel
 *   in another) receives changes through the `storage` event.
 * - Resettable: `reset()` restores the seed.
 *
 * State must be plain JSON. Update it immutably (return a new object from `set`).
 */
export interface DemoStore<S> {
  /** React hook: the current state. Re-renders on every change. */
  use(): S;
  get(): S;
  set(update: (state: S) => S): void;
  reset(): void;
  /** True when changes are being saved to this browser; false when running from memory only. */
  isPersistent(): boolean;
}

interface Options<S> {
  /** Unique per demo, lower-case, e.g. "ember-olive". */
  id: string;
  /** Bump when the shape of the state changes so old saved data is ignored. */
  version: number;
  seed: () => S;
}

export function createDemoStore<S>({ id, version, seed }: Options<S>): DemoStore<S> {
  const key = `ab-demo:${id}:v${version}`;
  const listeners = new Set<() => void>();
  let state: S | undefined;
  let serverState: S | undefined;
  let persistent = true;
  let watching = false;

  function read(): S {
    if (state !== undefined) return state;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        state = JSON.parse(raw) as S;
        return state;
      }
    } catch {
      // Unreadable or blocked storage: fall back to the sample data.
    }
    state = seed();
    write(state);
    return state;
  }

  function write(next: S) {
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
      persistent = true;
    } catch {
      persistent = false;
    }
  }

  function emit() {
    listeners.forEach((listener) => listener());
  }

  function onStorage(event: StorageEvent) {
    if (event.key !== key && event.key !== null) return;
    state = undefined;
    emit();
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    if (!watching && typeof window !== "undefined") {
      watching = true;
      window.addEventListener("storage", onStorage);
    }
    return () => {
      listeners.delete(listener);
    };
  }

  return {
    use: () => useSyncExternalStore(subscribe, read, () => (serverState ??= seed())),
    get: read,
    set(update) {
      const next = update(read());
      state = next;
      write(next);
      emit();
    },
    reset() {
      state = seed();
      write(state);
      emit();
    },
    isPersistent: () => persistent,
  };
}
