"use client";

import { useMemo, useState } from "react";
import { aud, audWhole, dateTimeOf } from "../../../_shared/format";
import { customerRows } from "../logic";
import type { CustomerRow, VantaState } from "../types";
import { Drawer } from "../ui/Drawer";
import ui from "../ui/ui.module.css";
import styles from "./admin.module.css";

type Seg = "all" | CustomerRow["segment"];

export function Customers({ state, onOpenOrder }: { state: VantaState; onOpenOrder: (id: string) => void }) {
  const [seg, setSeg] = useState<Seg>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const all = useMemo(() => customerRows(state), [state]);
  const rows = all.filter((c) => (seg === "all" || c.segment === seg) && (!q.trim() || `${c.name} ${c.email}`.toLowerCase().includes(q.trim().toLowerCase())));
  const selected = open ? all.find((c) => c.email === open) : undefined;
  const history = selected ? state.orders.filter((o) => o.email.toLowerCase() === selected.email).sort((a, b) => b.placedAt - a.placedAt) : [];

  return (
    <div className={styles.shell}>
      <div className={styles.pageHead}><div><p className={ui.eyebrow}>Audience</p><h1>Customers</h1></div>
        <label className={ui.field}><span className={ui.srOnly}>Search customers</span><input className={ui.input} style={{ minWidth: "min(18rem, 100%)" }} type="search" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} data-testid="customer-search" /></label>
      </div>
      <div className={styles.filterRow} role="group" aria-label="Segment">
        {(["all", "New", "Returning", "VIP"] as Seg[]).map((s) => <button key={s} type="button" className={ui.chip} aria-pressed={seg === s} onClick={() => setSeg(s)} data-testid={`segment-${s}`}>{s === "all" ? "Everyone" : s} · {s === "all" ? all.length : all.filter((c) => c.segment === s).length}</button>)}
      </div>
      <div className={styles.panel} style={{ padding: 0 }}>
        {rows.length ? (
          <div className={ui.tableWrap}>
            <table className={`${ui.table} ${ui.stack}`}>
              <caption className={ui.srOnly}>Customers</caption>
              <thead><tr><th scope="col">Customer</th><th scope="col">Location</th><th scope="col">Segment</th><th scope="col" className={ui.num}>Orders</th><th scope="col" className={ui.num}>Lifetime value</th><th scope="col">Last order</th></tr></thead>
              <tbody>{rows.slice(0, 60).map((c) => (
                <tr key={c.email} data-testid={`customer-row-${c.email}`}>
                  <td data-label="Customer"><button type="button" className={ui.rowBtn} onClick={() => setOpen(c.email)}>{c.name}</button><br /><span className={ui.hint}>{c.email}</span></td>
                  <td data-label="Location">{c.suburb} {c.state}</td>
                  <td data-label="Segment"><span className={`${ui.badge} ${c.segment === "VIP" ? ui.badgeSolid : ""}`}>{c.segment}</span></td>
                  <td data-label="Orders" className={ui.num}>{c.orders}</td>
                  <td data-label="Lifetime value" className={ui.num}>{audWhole(c.ltv)}</td>
                  <td data-label="Last order">{dateTimeOf(c.lastAt)}</td>
                </tr>))}</tbody>
            </table>
          </div>
        ) : <p className={styles.empty}>No customers match.</p>}
      </div>
      {rows.length > 60 ? <p className={ui.hint}>Showing the top 60 of {rows.length}. Search to narrow the list.</p> : null}

      <Drawer open={Boolean(selected)} onClose={() => setOpen(null)} title={selected?.name ?? "Customer"} wide testId="customer-drawer">
        {selected ? (
          <div className={styles.sheet}>
            <p>{selected.email}<br /><span className={ui.hint}>{selected.suburb} {selected.state}</span></p>
            <div className={styles.stateGroup}><span className={ui.badge}>{selected.segment}</span><span>{selected.orders} orders</span><span>{aud(selected.ltv)} lifetime value</span></div>
            <h3 className={ui.eyebrow}>Order history</h3>
            <ul className={styles.logList}>{history.map((o) => <li key={o.id}><button type="button" className={ui.rowBtn} onClick={() => { setOpen(null); onOpenOrder(o.id); }}>{o.id} · {o.status}</button><span className={ui.mono}>{aud(o.total)}</span></li>)}</ul>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
