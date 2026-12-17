"use client";

import { useMemo, useState } from "react";
import { aud, dateTimeOf } from "../../../_shared/format";
import type { OrderStatus, VantaState } from "../types";
import ui from "../ui/ui.module.css";
import styles from "./admin.module.css";

const FILTERS: ("all" | OrderStatus)[] = ["all", "placed", "packed", "shipped", "delivered", "cancelled"];

export function Orders({ state, onOpen }: { state: VantaState; onOpen: (id: string) => void }) {
  const [status, setStatus] = useState<"all" | OrderStatus>("all");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(25);
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: state.orders.length };
    for (const o of state.orders) c[o.status] = (c[o.status] ?? 0) + 1;
    return c;
  }, [state.orders]);
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.orders.filter((o) => (status === "all" || o.status === status) && (!needle || `${o.id} ${o.name} ${o.email}`.toLowerCase().includes(needle))).sort((a, b) => b.placedAt - a.placedAt);
  }, [state.orders, status, q]);

  return (
    <div className={styles.shell}>
      <div className={styles.pageHead}><div><p className={ui.eyebrow}>Fulfilment</p><h1>Orders</h1></div>
        <label className={ui.field}><span className={ui.srOnly}>Search orders</span><input className={ui.input} style={{ minWidth: "min(18rem, 100%)" }} type="search" placeholder="Search order, name or email" value={q} onChange={(e) => { setQ(e.target.value); setLimit(25); }} data-testid="order-search" /></label>
      </div>
      <div className={styles.filterRow} role="group" aria-label="Filter by status">
        {FILTERS.map((f) => <button key={f} type="button" className={ui.chip} aria-pressed={status === f} onClick={() => { setStatus(f); setLimit(25); }} data-testid={`order-filter-${f}`}>{f === "all" ? "All" : f[0].toUpperCase() + f.slice(1)} · {counts[f] ?? 0}</button>)}
      </div>
      <div className={styles.panel} style={{ padding: 0 }}>
        {rows.length ? (
          <div className={ui.tableWrap}>
            <table className={`${ui.table} ${ui.stack}`}>
              <caption className={ui.srOnly}>Orders</caption>
              <thead><tr><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Placed</th><th scope="col">Items</th><th scope="col">Status</th><th scope="col" className={ui.num}>Total</th></tr></thead>
              <tbody>
                {rows.slice(0, limit).map((o) => (
                  <tr key={o.id} className={o.id === state.highlightOrderId ? ui.hl : undefined} data-testid={`order-row-${o.id}`}>
                    <td data-label="Order"><button type="button" className={ui.rowBtn} onClick={() => onOpen(o.id)} aria-label={`Open order ${o.id}`}>{o.id}</button></td>
                    <td data-label="Customer">{o.name}<br /><span className={ui.hint}>{o.address.suburb} {o.address.state}</span></td>
                    <td data-label="Placed">{dateTimeOf(o.placedAt)}</td>
                    <td data-label="Items">{o.lines.reduce((n, l) => n + l.qty, 0)}</td>
                    <td data-label="Status"><span className={`${ui.badge} ${o.status === "cancelled" ? ui.badgeSignal : o.status === "delivered" ? ui.badgeGood : ""}`}>{o.status}</span>{o.refundedTotal ? <span className={`${ui.badge} ${ui.badgeSignal}`} style={{ marginLeft: 6 }}>refund</span> : null}</td>
                    <td data-label="Total" className={ui.num}>{aud(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className={styles.empty} data-testid="orders-empty">No orders match those filters.</p>}
      </div>
      {rows.length > limit ? <button type="button" className={ui.btn} onClick={() => setLimit(limit + 25)}>Show 25 more ({rows.length - limit} left)</button> : null}
    </div>
  );
}
