"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { aud, dayOf } from "../../../_shared/format";
import { useNow } from "../../../_shared/hooks";
import { useApp } from "../ctx";
import { promoUses, savePromo } from "../logic";
import { run } from "../store";
import type { Promo, PromoType, VantaState } from "../types";
import { Drawer } from "../ui/Drawer";
import ui from "../ui/ui.module.css";
import styles from "./admin.module.css";

interface Draft { code: string; type: PromoType; value: string; minSpend: string; expires: string; limit: string; description: string; active: boolean }
const BLANK: Draft = { code: "", type: "percent", value: "10", minSpend: "0", expires: "", limit: "", description: "", active: true };
const toDate = (ts: number | null) => (ts ? new Date(ts).toISOString().slice(0, 10) : "");
const describe = (p: Promo) => (p.type === "percent" ? `${p.value}% off` : p.type === "fixed" ? `${aud(p.value)} off` : "Free standard shipping");

export function Discounts({ state }: { state: VantaState }) {
  const { track, notify } = useApp();
  const now = useNow();
  const [editing, setEditing] = useState<{ isNew: boolean; draft: Draft } | null>(null);
  const [error, setError] = useState("");

  const edit = (p: Promo) => { setError(""); setEditing({ isNew: false, draft: { code: p.code, type: p.type, value: String(p.value), minSpend: String(p.minSpend), expires: toDate(p.expiresAt), limit: p.usageLimit === null ? "" : String(p.usageLimit), description: p.description, active: p.active } }); };
  const toggle = (p: Promo) => { const r = run((s) => savePromo(s, { ...p, active: !p.active }, false)); if (r.ok) notify(`${p.code} ${p.active ? "disabled" : "enabled"}. The storefront reflects it straight away.`); };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const d = editing.draft;
    const [y, m, day] = d.expires ? d.expires.split("-").map(Number) : [0, 0, 0];
    const promo: Promo = {
      code: d.code.trim().toUpperCase().replace(/\s+/g, ""), type: d.type, value: d.type === "freeship" ? 0 : Number(d.value), minSpend: Number(d.minSpend) || 0,
      expiresAt: d.expires ? new Date(y, m - 1, day, 23, 59, 59).getTime() : null, usageLimit: d.limit.trim() === "" ? null : Number(d.limit), active: d.active, description: d.description.trim() || describe({ code: "", type: d.type, value: Number(d.value), minSpend: 0, expiresAt: null, usageLimit: null, active: true, description: "" }),
    };
    const r = run((s) => savePromo(s, promo, editing.isNew));
    if (!r.ok) { setError(r.message); return; }
    track("feature", "promo-created");
    notify(`${promo.code} saved. Try it in the cart.`);
    setEditing(null);
  };
  const set = (patch: Partial<Draft>) => { setEditing((cur) => (cur ? { ...cur, draft: { ...cur.draft, ...patch } } : cur)); setError(""); };
  const d = editing?.draft;

  return (
    <div className={styles.shell}>
      <div className={styles.pageHead}><div><p className={ui.eyebrow}>Promotions</p><h1>Discounts</h1></div>
        <button type="button" className={`${ui.btn} ${ui.primary}`} onClick={() => { setError(""); setEditing({ isNew: true, draft: BLANK }); }} data-testid="new-promo">New discount</button></div>
      <div className={styles.panel} style={{ padding: 0 }}>
        <div className={ui.tableWrap}>
          <table className={`${ui.table} ${ui.stack}`}>
            <caption className={ui.srOnly}>Discount codes</caption>
            <thead><tr><th scope="col">Code</th><th scope="col">Offer</th><th scope="col" className={ui.num}>Min spend</th><th scope="col">Expires</th><th scope="col" className={ui.num}>Redemptions</th><th scope="col">Status</th><th scope="col"><span className={ui.srOnly}>Actions</span></th></tr></thead>
            <tbody>
              {state.promos.map((p) => {
                const used = promoUses(state.orders, p.code);
                const expired = p.expiresAt !== null && p.expiresAt < now;
                const exhausted = p.usageLimit !== null && used >= p.usageLimit;
                return (
                  <tr key={p.code} data-testid={`promo-row-${p.code}`}>
                    <td data-label="Code" className={ui.mono}><b>{p.code}</b></td>
                    <td data-label="Offer">{describe(p)}</td>
                    <td data-label="Min spend" className={ui.num}>{p.minSpend ? aud(p.minSpend) : "None"}</td>
                    <td data-label="Expires">{p.expiresAt ? dayOf(p.expiresAt) : "Never"}</td>
                    <td data-label="Redemptions" className={ui.num}>{used}{p.usageLimit !== null ? ` / ${p.usageLimit}` : ""}</td>
                    <td data-label="Status"><span className={`${ui.badge} ${!p.active || expired || exhausted ? ui.badgeSignal : ui.badgeGood}`}>{!p.active ? "Disabled" : expired ? "Expired" : exhausted ? "Used up" : "Live"}</span></td>
                    <td data-label="Actions"><div className={styles.stateGroup} style={{ justifyContent: "flex-end" }}>
                      <button type="button" className={`${ui.btn} ${ui.small}`} onClick={() => edit(p)} aria-label={`Edit ${p.code}`}>Edit</button>
                      <button type="button" className={`${ui.btn} ${ui.small}`} onClick={() => toggle(p)} aria-label={`${p.active ? "Disable" : "Enable"} ${p.code}`} data-testid={`promo-toggle-${p.code}`}>{p.active ? "Disable" : "Enable"}</button>
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Drawer open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.isNew ? "New discount" : `Edit ${d?.code ?? ""}`} testId="promo-drawer">
        {d ? (
          <form className={styles.formGrid} onSubmit={submit} noValidate>
            <label className={ui.field}><span className={ui.label}>Code</span><input className={ui.input} value={d.code} disabled={!editing?.isNew} onChange={(e) => set({ code: e.target.value })} placeholder="SPRING20" data-autofocus data-testid="promo-code" /></label>
            <label className={ui.field}><span className={ui.label}>Type</span>
              <select className={ui.select} value={d.type} onChange={(e) => set({ type: e.target.value as PromoType })} data-testid="promo-type">
                <option value="percent">Percentage off</option><option value="fixed">Fixed amount off</option><option value="freeship">Free standard shipping</option>
              </select></label>
            {d.type !== "freeship" ? <label className={ui.field}><span className={ui.label}>{d.type === "percent" ? "Percentage (1 to 90)" : "Amount (AUD)"}</span><input className={ui.input} type="number" min={1} value={d.value} onChange={(e) => set({ value: e.target.value })} data-testid="promo-value" /></label> : null}
            <div className={ui.grid2}>
              <label className={ui.field}><span className={ui.label}>Minimum spend (AUD)</span><input className={ui.input} type="number" min={0} value={d.minSpend} onChange={(e) => set({ minSpend: e.target.value })} data-testid="promo-min" /></label>
              <label className={ui.field}><span className={ui.label}>Usage limit (blank = unlimited)</span><input className={ui.input} type="number" min={1} value={d.limit} onChange={(e) => set({ limit: e.target.value })} data-testid="promo-limit" /></label>
            </div>
            <label className={ui.field}><span className={ui.label}>Expiry date (optional)</span><input className={ui.input} type="date" value={d.expires} onChange={(e) => set({ expires: e.target.value })} data-testid="promo-expiry" /></label>
            <label className={ui.field}><span className={ui.label}>Description</span><input className={ui.input} value={d.description} onChange={(e) => set({ description: e.target.value })} placeholder="Shown to the customer when applied" /></label>
            <label className={styles.stateGroup} style={{ minHeight: 44 }}><input type="checkbox" checked={d.active} onChange={(e) => set({ active: e.target.checked })} style={{ width: 20, height: 20 }} /> Active</label>
            {error ? <p className={ui.error} role="alert" data-testid="promo-error">{error}</p> : null}
            <button type="submit" className={`${ui.btn} ${ui.primary}`} data-testid="promo-save">Save discount</button>
          </form>
        ) : null}
      </Drawer>
    </div>
  );
}
