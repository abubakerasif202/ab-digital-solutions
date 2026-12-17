"use client";

import { useCallback, useMemo, useState } from "react";
import type { DemoAppProps } from "../../_shared/types";
import { AdminApp } from "./admin/AdminApp";
import { AppProvider } from "./ctx";
import type { AppCtx } from "./ctx";
import { CustomerApp } from "./customer/CustomerApp";
import type { CustomerNav, Route } from "./customer/route";
import { DEFAULT_FILTERS } from "./logic";
import type { ShopFilters } from "./logic";
import { store } from "./store";
import type { ShippingMethod } from "./types";
import { CloseIcon } from "./ui/icons";
import ui from "./ui/ui.module.css";
import styles from "./customer/customer.module.css";

interface Toast { id: number; text: string; tone: "info" | "signal" }
let toastSeq = 0;

/** VANTA Objects: a premium storefront and a business command centre sharing one live store. */
export default function VantaApp({ view, onViewChange, track }: DemoAppProps) {
  const state = store.use();
  // Customer navigation lives here so it survives a trip to the dashboard and back.
  const [route, setRoute] = useState<Route>({ name: "home" });
  const [filters, setFilters] = useState<ShopFilters>(DEFAULT_FILTERS);
  const [method, setMethod] = useState<ShippingMethod>("standard");
  const [toasts, setToasts] = useState<Toast[]>([]);

  const notify = useCallback((text: string, tone: "info" | "signal" = "info") => {
    const id = ++toastSeq;
    setToasts((cur) => [...cur.slice(-2), { id, text, tone }]);
    window.setTimeout(() => setToasts((cur) => cur.filter((t) => t.id !== id)), 4500);
  }, []);

  const ctx = useMemo<AppCtx>(() => ({
    track,
    notify,
    goAdmin: () => { track("feature", "view-dashboard"); onViewChange("admin"); },
    goShop: () => onViewChange("customer"),
  }), [track, notify, onViewChange]);

  const nav: CustomerNav = { route, setRoute, filters, setFilters, method, setMethod };

  return (
    <AppProvider value={ctx}>
      <div className={styles.root} data-testid="vanta-root" data-view={view}>
        <a href="#vanta-main" className={ui.srOnly} onClick={(e) => { e.preventDefault(); document.getElementById(view === "admin" ? "vanta-admin-main" : "vanta-main")?.focus(); }}>Skip to content</a>
        {view === "admin" ? <AdminApp state={state} /> : <CustomerApp state={state} nav={nav} />}
        <div className={ui.toasts} aria-live="polite" style={{ zIndex: 90 }}>
          {toasts.map((t) => (
            <div key={t.id} className={`${ui.toast} ${t.tone === "signal" ? ui.toastSignal : ""}`}>
              <p>{t.text}</p>
              <button type="button" className={ui.iconBtn} aria-label="Dismiss" onClick={() => setToasts((cur) => cur.filter((x) => x.id !== t.id))}><CloseIcon /></button>
            </div>
          ))}
        </div>
      </div>
    </AppProvider>
  );
}

/** Restore the sample data. The shell remounts the app afterwards. */
export function resetDemo() {
  store.reset();
}
