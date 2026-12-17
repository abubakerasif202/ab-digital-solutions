import { useSyncExternalStore } from "react";

/* ---- useNow: a shared one-second clock -------------------------------------------------------- */

const clockListeners = new Set<() => void>();
let clockValue = 0;
let clockTimer: ReturnType<typeof setInterval> | undefined;

function subscribeClock(listener: () => void) {
  clockListeners.add(listener);
  if (!clockTimer) {
    clockValue = Date.now();
    clockTimer = setInterval(() => {
      clockValue = Date.now();
      clockListeners.forEach((notify) => notify());
    }, 1000);
  }
  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size === 0 && clockTimer) {
      clearInterval(clockTimer);
      clockTimer = undefined;
    }
  };
}

const readClock = () => clockValue || (clockValue = Date.now());

/**
 * The current time in milliseconds, refreshed every second while something is using it. Use it for
 * timers and "5 min ago" labels instead of calling Date.now() while rendering. Keep the component
 * that calls it small, because it re-renders every second.
 */
export function useNow(): number {
  return useSyncExternalStore(subscribeClock, readClock, () => 0);
}

/* ---- useReducedMotion ------------------------------------------------------------------------- */

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribeMotion(listener: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

/** True when the visitor asked the system for less motion. Skip or shorten animations when it is. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribeMotion, () => window.matchMedia(QUERY).matches, () => false);
}

/* ---- useMediaQuery ---------------------------------------------------------------------------- */

/** Reactive CSS media query, e.g. useMediaQuery("(max-width: 720px)"). False on the server. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (listener) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", listener);
      return () => media.removeEventListener("change", listener);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
