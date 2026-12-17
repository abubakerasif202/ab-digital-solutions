"use client";

import { useState } from "react";
import { dateTimeOf } from "../../../_shared/format";
import { useApp } from "../ctx";
import { inventoryAlerts, markNoticesRead } from "../logic";
import { patch } from "../store";
import type { VantaState } from "../types";
import { Drawer } from "../ui/Drawer";
import { BellIcon, CloseIcon } from "../ui/icons";
import ui from "../ui/ui.module.css";
import { Customers } from "./Customers";
import { Discounts } from "./Discounts";
import { Inventory } from "./Inventory";
import { OrderDrawer } from "./OrderDrawer";
import { Orders } from "./Orders";
import { Overview } from "./Overview";
import { Products } from "./Products";
import styles from "./admin.module.css";

const TABS = [["overview", "Overview"], ["orders", "Orders"], ["products", "Products"], ["inventory", "Inventory"], ["customers", "Customers"], ["discounts", "Discounts"]] as const;
type Tab = (typeof TABS)[number][0];

export function AdminApp({ state }: { state: VantaState }) {
  const { goShop } = useApp();
  const [tab, setTab] = useState<Tab>("overview");
  const [orderId, setOrderId] = useState<string | null>(null);
  const [bell, setBell] = useState(false);
  const [dismissed, setDismissed] = useState<string[]>([]);

  const unread = state.notices.filter((n) => !n.read).length;
  const alerts = inventoryAlerts(state.products);
  const toast = state.notices.filter((n) => !n.read && (n.kind === "low-stock" || n.kind === "out-of-stock") && !dismissed.includes(n.id)).sort((a, b) => b.at - a.at)[0];
  const sortedNotices = [...state.notices].sort((a, b) => b.at - a.at).slice(0, 30);

  return (
    <div>
      <div className={styles.bar}>
        <div className={styles.barInner}>
          <div className={styles.title}><b>VANTA</b><span>Command centre</span></div>
          <nav className={styles.tabs} aria-label="Dashboard sections">
            {TABS.map(([id, label]) => (
              <button key={id} type="button" className={styles.tab} aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)} data-testid={`admin-tab-${id}`}>
                {label}{id === "inventory" && alerts.length ? <span className={styles.dot} aria-label={`${alerts.length} alerts`}>{alerts.length}</span> : null}
              </button>
            ))}
          </nav>
          <div className={styles.barTools}>
            <button type="button" className={`${ui.btn} ${ui.small}`} onClick={goShop} data-testid="back-to-store">Back to the store</button>
            <button type="button" className={ui.iconBtn} onClick={() => { setBell(true); }} aria-label={`Notifications, ${unread} unread`} data-testid="bell">
              <BellIcon />{unread ? <span className={`${ui.count} ${ui.countSignal}`} data-testid="bell-count">{unread}</span> : null}
            </button>
          </div>
        </div>
      </div>

      {alerts.length && tab !== "inventory" ? (
        <div className={styles.shell} style={{ paddingBottom: 0 }}>
          <div className={styles.banner} role="status" data-testid="alert-banner">
            <b>{alerts.length} {alerts.length === 1 ? "product is" : "products are"} at or below the reorder point.</b>
            <span>{alerts.slice(0, 3).map((p) => p.name).join(", ")}{alerts.length > 3 ? "…" : ""}</span>
            <button type="button" className={`${ui.btn} ${ui.small}`} onClick={() => setTab("inventory")}>Review stock</button>
          </div>
        </div>
      ) : null}

      <main id="vanta-admin-main" tabIndex={-1}>
        {tab === "overview" ? <Overview state={state} onOpenOrder={setOrderId} goTab={(t) => setTab(t as Tab)} /> : null}
        {tab === "orders" ? <Orders state={state} onOpen={setOrderId} /> : null}
        {tab === "products" ? <Products state={state} /> : null}
        {tab === "inventory" ? <Inventory state={state} /> : null}
        {tab === "customers" ? <Customers state={state} onOpenOrder={setOrderId} /> : null}
        {tab === "discounts" ? <Discounts state={state} /> : null}
      </main>

      <OrderDrawer state={state} orderId={orderId} onClose={() => setOrderId(null)} />

      <Drawer open={bell} onClose={() => { setBell(false); patch(markNoticesRead); }} title="Notifications" testId="notice-drawer">
        {sortedNotices.length ? sortedNotices.map((n) => (
          <div key={n.id} className={styles.notice} data-unread={!n.read} data-testid={`notice-${n.kind}`}>
            <b>{n.text}</b><small>{dateTimeOf(n.at)} · {n.kind.replace("-", " ")}</small>
          </div>
        )) : <p className={styles.empty}>Nothing to report.</p>}
      </Drawer>

      <div className={ui.toasts} style={{ bottom: "5.5rem" }} aria-live="polite">
        {toast ? (
          <div className={`${ui.toast} ${ui.toastSignal}`} data-testid="low-stock-toast">
            <p><b>{toast.kind === "out-of-stock" ? "Out of stock" : "Low stock"}</b><br />{toast.text}</p>
            <button type="button" className={ui.iconBtn} onClick={() => setDismissed([...dismissed, toast.id])} aria-label="Dismiss alert"><CloseIcon /></button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
