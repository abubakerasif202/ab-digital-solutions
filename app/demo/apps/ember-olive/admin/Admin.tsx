"use client";

import { ACTIVE, acknowledgeOrders } from "../orders";
import { patchUi, store, update, useUi } from "../store";
import type { AdminTab } from "../store";
import { useNow } from "../../../_shared/hooks";
import { aud, cx, longDayOf, timeOf } from "../../../_shared/format";
import { Tonight } from "./Tonight";
import { Orders } from "./Orders";
import { Kitchen } from "./Kitchen";
import { Tables } from "./Tables";
import { MenuEditor } from "./MenuEditor";
import { Inventory } from "./Inventory";
import { Roster } from "./Roster";
import { Analytics } from "./Analytics";
import a from "./admin.module.css";
import s from "../ui/shared.module.css";

const TABS: { id: AdminTab; label: string }[] = [
  { id: "tonight", label: "Tonight" },
  { id: "orders", label: "Orders" },
  { id: "kitchen", label: "Kitchen" },
  { id: "tables", label: "Tables" },
  { id: "menu", label: "Menu" },
  { id: "inventory", label: "Stock" },
  { id: "roster", label: "Roster" },
  { id: "analytics", label: "Sales" },
];

function Clock() {
  const now = useNow();
  if (!now) return <div className={a.clock}>--:--</div>;
  return (
    <div className={a.clock} aria-label="Current time">
      {timeOf(now)}
      <small>{longDayOf(now)}</small>
    </div>
  );
}

export function Admin() {
  const ui = useUi();
  const state = store.use();
  const fresh = state.orders.filter((o) => o.fresh);
  const active = state.orders.filter((o) => ACTIVE.includes(o.status)).length;
  const latest = fresh[0];

  return (
    <div className={a.root} data-testid="admin-root">
      <nav className={a.side} aria-label="Service console">
        <div className={a.logo}>
          Ember <em>&amp;</em> Olive
        </div>
        <div className={a.logoSub}>Service console</div>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={cx(a.tabBtn, ui.adminTab === t.id && a.tabOn)}
            aria-current={ui.adminTab === t.id ? "page" : undefined}
            onClick={() => patchUi({ adminTab: t.id })}
            data-testid={`admin-tab-${t.id}`}
          >
            <span>{t.label}</span>
            {t.id === "kitchen" && active > 0 && <span className={a.pill}>{active}</span>}
            {t.id === "orders" && fresh.length > 0 && <span className={a.pill}>{fresh.length} new</span>}
          </button>
        ))}
        <Clock />
      </nav>
      <main className={a.main} id="eo-admin-main" tabIndex={-1}>
        {latest && (
          <div className={a.toast} role="status" data-testid="new-order-toast">
            <span className={a.liveDot} aria-hidden="true" />
            <strong>
              New order {latest.number}
              {fresh.length > 1 ? ` and ${fresh.length - 1} more` : ""}
            </strong>
            <span>
              {latest.channel} &middot; {aud(latest.total)}
            </span>
            <span className={a.actions} style={{ marginLeft: "auto" }}>
              <button type="button" className={cx(s.btn, s.small, s.ember)} onClick={() => patchUi({ adminTab: "orders", adminOrderId: latest.id })} data-testid="toast-view">
                View order
              </button>
              <button type="button" className={cx(s.btn, s.small, s.ghost)} onClick={() => update((st) => acknowledgeOrders(st))} data-testid="toast-dismiss">
                Dismiss
              </button>
            </span>
          </div>
        )}
        {ui.adminTab === "tonight" && <Tonight />}
        {ui.adminTab === "orders" && <Orders />}
        {ui.adminTab === "kitchen" && <Kitchen />}
        {ui.adminTab === "tables" && <Tables />}
        {ui.adminTab === "menu" && <MenuEditor />}
        {ui.adminTab === "inventory" && <Inventory />}
        {ui.adminTab === "roster" && <Roster />}
        {ui.adminTab === "analytics" && <Analytics />}
      </main>
    </div>
  );
}
