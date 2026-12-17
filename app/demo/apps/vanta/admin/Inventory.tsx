"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { dateTimeOf } from "../../../_shared/format";
import { useApp } from "../ctx";
import { adjustStock, inventoryAlerts, productStock, stockState } from "../logic";
import { run } from "../store";
import type { Product, VantaState } from "../types";
import { Drawer } from "../ui/Drawer";
import ui from "../ui/ui.module.css";
import styles from "./admin.module.css";

const REASONS = ["Received delivery", "Stocktake correction", "Damaged or lost", "Returned to supplier"];

function Adjust({ product, state }: { product: Product; state: VantaState }) {
  const { track, notify } = useApp();
  const [key, setKey] = useState(Object.keys(product.stock)[0] ?? "");
  const [qty, setQty] = useState("10");
  const [dir, setDir] = useState<1 | -1>(1);
  const [reason, setReason] = useState(REASONS[0]);
  const [error, setError] = useState("");
  const label = (k: string) => { const [c, o] = k.split("|"); const col = product.colourways.find((x) => x.id === c)?.name ?? c; const opt = product.options.find((x) => x.id === o)?.label ?? o; return opt === "Standard" ? col : `${col} · ${opt}`; };
  const log = state.stockLog.filter((l) => l.productId === product.id).slice(0, 8);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = Math.floor(Number(qty));
    if (!(n > 0)) { setError("Enter a whole number of units above zero."); return; }
    const r = run((s, now) => adjustStock(s, product.id, key, dir * n, reason, now));
    if (!r.ok) { setError(r.message); return; }
    setError("");
    track("feature", "stock-adjust");
    notify(`${dir > 0 ? "Received" : "Removed"} ${n} unit${n === 1 ? "" : "s"} of ${product.name}.`);
  };

  return (
    <div className={styles.sheet}>
      <ul className={styles.logList}>{Object.entries(product.stock).map(([k, v]) => <li key={k}><span>{label(k)}</span><b className={ui.mono} data-testid={`variant-stock-${product.id}-${k.replace("|", "-")}`}>{v}</b></li>)}</ul>
      <form className={styles.formGrid} onSubmit={submit} noValidate>
        <label className={ui.field}><span className={ui.label}>Variant</span><select className={ui.select} value={key} onChange={(e) => setKey(e.target.value)} data-testid="adjust-variant">{Object.keys(product.stock).map((k) => <option key={k} value={k}>{label(k)}</option>)}</select></label>
        <div className={styles.stateGroup} role="group" aria-label="Direction">
          <button type="button" className={ui.chip} aria-pressed={dir === 1} onClick={() => { setDir(1); setReason(REASONS[0]); }} data-testid="adjust-receive">Receive stock</button>
          <button type="button" className={ui.chip} aria-pressed={dir === -1} onClick={() => { setDir(-1); setReason(REASONS[2]); }} data-testid="adjust-remove">Remove stock</button>
        </div>
        <div className={ui.grid2}>
          <label className={ui.field}><span className={ui.label}>Units</span><input className={ui.input} type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} data-testid="adjust-qty" /></label>
          <label className={ui.field}><span className={ui.label}>Reason</span><select className={ui.select} value={reason} onChange={(e) => setReason(e.target.value)} data-testid="adjust-reason">{REASONS.map((r) => <option key={r}>{r}</option>)}</select></label>
        </div>
        {error ? <p className={ui.error} role="alert">{error}</p> : null}
        <button type="submit" className={`${ui.btn} ${ui.primary}`} data-testid="adjust-apply">Apply adjustment</button>
      </form>
      <h3 className={ui.eyebrow}>Recent movements</h3>
      <ul className={styles.logList} data-testid="stock-log">{log.length ? log.map((l) => <li key={l.id}><span>{l.delta > 0 ? "+" : ""}{l.delta} · {l.reason}<br /><span className={ui.hint}>{dateTimeOf(l.at)} · now {l.after}</span></span></li>) : <li className={ui.hint}>No movements recorded yet.</li>}</ul>
    </div>
  );
}

export function Inventory({ state }: { state: VantaState }) {
  const [open, setOpen] = useState<string | null>(null);
  const alerts = inventoryAlerts(state.products);
  const product = open ? state.products.find((p) => p.id === open) : undefined;
  const rows = [...state.products].sort((a, b) => productStock(a) / Math.max(1, a.reorderPoint) - productStock(b) / Math.max(1, b.reorderPoint));

  return (
    <div className={styles.shell}>
      <div className={styles.pageHead}><div><p className={ui.eyebrow}>Stock</p><h1>Inventory</h1></div></div>
      {alerts.length ? (
        <div className={styles.banner} role="status" data-testid="low-stock-banner">
          <b>{alerts.length} {alerts.length === 1 ? "product needs" : "products need"} attention</b>
          <span>{alerts.slice(0, 4).map((p) => `${p.name} (${productStock(p)})`).join(", ")}{alerts.length > 4 ? "…" : ""}</span>
        </div>
      ) : <p className={ui.ok} data-testid="stock-healthy">Every product is above its reorder point.</p>}
      <div className={styles.panel} style={{ padding: 0 }}>
        <div className={ui.tableWrap}>
          <table className={`${ui.table} ${ui.stack}`}>
            <caption className={ui.srOnly}>Stock against reorder points</caption>
            <thead><tr><th scope="col">Product</th><th scope="col">Stock level</th><th scope="col" className={ui.num}>On hand</th><th scope="col" className={ui.num}>Reorder at</th><th scope="col">State</th><th scope="col"><span className={ui.srOnly}>Adjust</span></th></tr></thead>
            <tbody>{rows.map((p) => {
              const total = productStock(p);
              const st = stockState(p);
              const scale = Math.max(p.reorderPoint * 3, total, 1);
              return (
                <tr key={p.id} data-testid={`inventory-row-${p.id}`}>
                  <td data-label="Product"><b>{p.name}</b><br /><span className={ui.hint}>{p.sku}</span></td>
                  <td data-label="Stock level"><div className={styles.stockBar} role="img" aria-label={`${total} on hand, reorder at ${p.reorderPoint}`}><div className={styles.track}><i data-state={st} style={{ width: `${(total / scale) * 100}%` }} /><span className={styles.marker} style={{ left: `${(p.reorderPoint / scale) * 100}%` }} /></div></div></td>
                  <td data-label="On hand" className={ui.num} data-testid={`stock-${p.id}`}>{total}</td>
                  <td data-label="Reorder at" className={ui.num}>{p.reorderPoint}</td>
                  <td data-label="State"><span className={`${ui.badge} ${st === "ok" ? ui.badgeGood : ui.badgeSignal}`} data-testid={`stock-state-${p.id}`}>{st === "out" ? "Out of stock" : st === "low" ? "Low" : "Healthy"}</span></td>
                  <td data-label="Adjust"><button type="button" className={`${ui.btn} ${ui.small}`} onClick={() => setOpen(p.id)} aria-label={`Adjust stock for ${p.name}`} data-testid={`adjust-${p.id}`}>Adjust</button></td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      </div>
      <Drawer open={Boolean(product)} onClose={() => setOpen(null)} title={product ? `Stock: ${product.name}` : "Stock"} testId="stock-drawer">
        {product ? <Adjust key={product.id} product={product} state={state} /> : null}
      </Drawer>
    </div>
  );
}
