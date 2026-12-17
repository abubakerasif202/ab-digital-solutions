"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { aud, dateTimeOf } from "../../../_shared/format";
import { useApp } from "../ctx";
import { NEXT_STATUS, addOrderNote, advanceOrder, cancelOrder, refundOrder, trackingNumberFor } from "../logic";
import { run } from "../store";
import type { Order, VantaState } from "../types";
import { Drawer } from "../ui/Drawer";
import ui from "../ui/ui.module.css";
import styles from "./admin.module.css";

const ACTION: Record<string, string> = { placed: "Mark as packed", packed: "Mark as shipped", shipped: "Mark as delivered" };

function RefundForm({ order, onDone }: { order: Order; onDone: (msg: string) => void }) {
  const { track } = useApp();
  const [mode, setMode] = useState<"full" | "partial">("full");
  const [qty, setQty] = useState<Record<number, number>>({});
  const [reason, setReason] = useState("");
  const [restock, setRestock] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const lines = order.lines.map((l, index) => ({ index, qty: Math.min(qty[index] ?? 0, l.qty - l.refundedQty) })).filter((l) => l.qty > 0);
    if (mode === "partial" && !lines.length) { setError("Choose at least one item to refund."); return; }
    if (!reason.trim()) { setError("Add a reason for the refund."); return; }
    setBusy(true);
    window.setTimeout(() => {
      const r = run((s, now) => refundOrder(s, { orderId: order.id, mode, lines, reason, restock }, now));
      setBusy(false);
      if (!r.ok) { setError(r.message); return; }
      track("complete", "refund-issued");
      onDone(`Refund issued on ${order.id}.`);
    }, 450);
  };

  return (
    <form onSubmit={submit} className={styles.formGrid} noValidate>
      <fieldset className={styles.stateGroup} style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className={ui.srOnly}>Refund type</legend>
        <button type="button" className={ui.chip} aria-pressed={mode === "full"} onClick={() => setMode("full")} data-testid="refund-mode-full">Full refund</button>
        <button type="button" className={ui.chip} aria-pressed={mode === "partial"} onClick={() => setMode("partial")} data-testid="refund-mode-partial">Partial refund</button>
      </fieldset>
      {mode === "partial" ? (
        <div className={styles.lines}>
          {order.lines.map((l, i) => {
            const left = l.qty - l.refundedQty;
            return (
              <label key={l.sku + i} className={styles.lineRow}>
                <span>{l.name} <span className={ui.hint}>({l.variantLabel}) · {left} refundable</span></span>
                <input className={ui.input} style={{ width: 84 }} type="number" min={0} max={left} disabled={left === 0} value={qty[i] ?? 0} onChange={(e) => setQty({ ...qty, [i]: Math.max(0, Math.min(left, Number(e.target.value) || 0)) })} aria-label={`Quantity of ${l.name} to refund`} data-testid={`refund-qty-${i}`} />
              </label>
            );
          })}
        </div>
      ) : <p className={ui.hint}>Refunds the remaining {aud(order.total - order.refundedTotal)} on this order.</p>}
      <label className={ui.field}><span className={ui.label}>Reason</span><input className={ui.input} value={reason} onChange={(e) => { setReason(e.target.value); setError(""); }} placeholder="Arrived damaged" data-testid="refund-reason" /></label>
      <label className={styles.stateGroup} style={{ minHeight: 44 }}><input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} style={{ width: 20, height: 20 }} data-testid="refund-restock" /> Return the items to stock</label>
      {error ? <p className={ui.error} role="alert">{error}</p> : null}
      <button type="submit" className={`${ui.btn} ${ui.signal}`} disabled={busy} data-testid={`refund-${order.id}`}>{busy ? "Issuing refund…" : "Issue refund"}</button>
    </form>
  );
}

export function OrderDrawer({ state, orderId, onClose }: { state: VantaState; orderId: string | null; onClose: () => void }) {
  const { track, notify } = useApp();
  const order = orderId ? state.orders.find((o) => o.id === orderId) : undefined;
  const [tracking, setTracking] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const [refunding, setRefunding] = useState(false);

  const act = (fn: () => { ok: boolean; message?: string }, ok: string) => { const r = fn(); setMsg(r.ok ? "" : r.message ?? "That did not work."); if (r.ok) notify(ok); return r.ok; };
  const refundable = order ? order.status !== "cancelled" && order.refundedTotal < order.total : false;
  const next = order ? NEXT_STATUS[order.status] : undefined;

  return (
    <Drawer open={Boolean(order)} onClose={() => { setMsg(""); setRefunding(false); onClose(); }} title={order ? `Order ${order.id}` : "Order"} wide testId="order-drawer">
      {order ? (
        <div className={styles.sheet}>
          <div className={styles.stateGroup}><span className={ui.badge} data-testid="order-status">{order.status}</span><span className={ui.hint}>Placed {dateTimeOf(order.placedAt)}{order.promoCode ? ` · ${order.promoCode}` : ""}</span></div>
          <p>{order.name} · {order.email}{order.phone ? ` · ${order.phone}` : ""}<br /><span className={ui.hint}>{order.address.line1 ? `${order.address.line1}, ` : ""}{order.address.suburb} {order.address.state} {order.address.postcode} · card ending {order.cardLast4}</span></p>
          <div className={styles.lines}>
            {order.lines.map((l, i) => <div key={l.sku + i} className={styles.lineRow}><span>{l.qty} × {l.name} <span className={ui.hint}>({l.variantLabel}){l.refundedQty ? ` · ${l.refundedQty} refunded` : ""}</span></span><span className={ui.mono}>{aud(l.unitPrice * l.qty)}</span></div>)}
          </div>
          <ul className={styles.logList}>
            <li><span>Subtotal</span><span className={ui.mono}>{aud(order.subtotal)}</span></li>
            {order.discount ? <li><span>Discount</span><span className={ui.mono}>−{aud(order.discount)}</span></li> : null}
            <li><span>Shipping ({order.method})</span><span className={ui.mono}>{aud(order.shipping)}</span></li>
            <li><b>Total</b><b className={ui.mono}>{aud(order.total)}</b></li>
            {order.refundedTotal ? <li><span>Refunded</span><span className={ui.mono} data-testid="order-refunded">−{aud(order.refundedTotal)}</span></li> : null}
          </ul>

          {next ? (
            <div className={styles.formGrid}>
              {order.status === "packed" ? (
                <label className={ui.field}><span className={ui.label}>Tracking number</span>
                  <input className={ui.input} value={tracking} onChange={(e) => setTracking(e.target.value.toUpperCase())} placeholder={trackingNumberFor(order)} data-testid="tracking-input" /></label>
              ) : null}
              <button type="button" className={`${ui.btn} ${ui.primary}`} data-testid={`advance-${order.id}`}
                onClick={() => { if (act(() => run((s, now) => advanceOrder(s, order.id, now, tracking || undefined)), `${order.id} is now ${next}.`)) { track("feature", "order-fulfil"); setTracking(""); } }}>
                {ACTION[order.status]}
              </button>
            </div>
          ) : null}
          {order.status !== "delivered" && order.status !== "cancelled" ? (
            <button type="button" className={`${ui.btn} ${ui.danger}`} onClick={() => act(() => run((s, now) => cancelOrder(s, order.id, now)), `${order.id} cancelled and stock returned.`)} data-testid={`cancel-${order.id}`}>Cancel order and restock</button>
          ) : null}
          {msg ? <p className={ui.error} role="alert">{msg}</p> : null}

          {refundable ? (refunding ? <RefundForm key={order.id} order={order} onDone={(m) => { setRefunding(false); notify(m); }} /> : <button type="button" className={ui.btn} onClick={() => setRefunding(true)} data-testid={`refund-open-${order.id}`}>Refund this order…</button>) : null}

          <section><h3 className={ui.eyebrow}>Fulfilment events</h3>
            <ol className={styles.logList} style={{ marginTop: "0.6rem" }}>{[...order.events].sort((a, b) => b.at - a.at).map((e) => <li key={`${e.at}${e.text}`}><span>{e.text}</span><span className={ui.hint}>{dateTimeOf(e.at)}</span></li>)}</ol></section>

          <section><h3 className={ui.eyebrow}>Internal notes</h3>
            <ul className={styles.logList} style={{ marginTop: "0.6rem" }}>{order.notes.length ? order.notes.map((n, i) => <li key={i}>{n}</li>) : <li className={ui.hint}>No notes yet.</li>}</ul>
            <form style={{ display: "flex", gap: "0.5rem", marginTop: "0.8rem" }} onSubmit={(e) => { e.preventDefault(); if (act(() => run((s) => addOrderNote(s, order.id, note)), "Note saved.")) setNote(""); }}>
              <label className={ui.srOnly} htmlFor="note-in">Add a note</label>
              <input id="note-in" className={ui.input} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note for the team" data-testid="note-input" />
              <button type="submit" className={ui.btn}>Add</button>
            </form></section>
        </div>
      ) : null}
    </Drawer>
  );
}
