"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { aud, dateTimeOf } from "../../../_shared/format";
import { useApp } from "../ctx";
import type { Order, OrderStatus, VantaState } from "../types";
import ui from "../ui/ui.module.css";
import styles from "./customer.module.css";

const STAGES: { id: OrderStatus; label: string }[] = [
  { id: "placed", label: "Placed" }, { id: "packed", label: "Packed" }, { id: "shipped", label: "Shipped" }, { id: "delivered", label: "Delivered" },
];

function OrderView({ order }: { order: Order }) {
  const reached = order.status === "cancelled" ? 0 : STAGES.findIndex((s) => s.id === order.status);
  const events = [...order.events].sort((a, b) => b.at - a.at);
  return (
    <article className={styles.orderCard} data-testid={`track-order-${order.id}`} aria-label={`Order ${order.id}`}>
      <div className={styles.orderHead}>
        <div><p className={ui.eyebrow}>Order</p><h2>{order.id}</h2><p className={styles.cartMeta}>Placed {dateTimeOf(order.placedAt)} · {aud(order.total)}</p></div>
        <span className={`${ui.badge} ${order.status === "cancelled" ? ui.badgeSignal : order.status === "delivered" ? ui.badgeGood : ""}`} data-testid="track-status">{order.status}</span>
      </div>
      {order.status === "cancelled" ? <p className={styles.warn}>This order was cancelled and any payment would be returned.</p> : (
        <div className={styles.steps} aria-label="Progress">
          {STAGES.map((s, i) => <div key={s.id} data-done={i <= reached}>{s.label}{i <= reached ? <span className={ui.srOnly}> (done)</span> : null}</div>)}
        </div>
      )}
      {order.tracking ? <p className={ui.mono} style={{ fontSize: "0.875rem" }}>{order.tracking.carrier} · {order.tracking.number}</p> : null}
      <ol className={styles.timeline} aria-label="Tracking events">
        {events.map((e, i) => (
          <li key={`${e.at}-${e.text}`} data-done="true" data-latest={i === 0}><i /><div><b>{e.text}</b><small>{dateTimeOf(e.at)}{e.place ? ` · ${e.place}` : ""}</small></div></li>
        ))}
      </ol>
      {order.refunds.length ? (
        <div>
          <h3 style={{ fontSize: "1rem", marginBottom: "0.5rem" }}>Refunds</h3>
          <ul style={{ margin: 0, paddingLeft: "1.1rem", color: "var(--v-silver)" }}>
            {order.refunds.map((r) => <li key={r.id}>{aud(r.amount)} refunded on {dateTimeOf(r.at)} ({r.reason})</li>)}
          </ul>
        </div>
      ) : null}
    </article>
  );
}

export function Track({ state, focusId }: { state: VantaState; focusId: string | null }) {
  const { track } = useApp();
  const [number, setNumber] = useState("");
  const [email, setEmail] = useState("");
  const [found, setFound] = useState<string | null>(focusId);
  const [error, setError] = useState("");
  const mine = state.sessionOrderIds.map((id) => state.orders.find((o) => o.id === id)).filter((o): o is Order => Boolean(o)).reverse();
  const selected = found ? state.orders.find((o) => o.id === found) : null;

  const lookup = (event: FormEvent) => {
    event.preventDefault();
    const id = number.trim().toUpperCase().replace(/^#/, "");
    const wanted = /^\d+$/.test(id) ? `VO-${id}` : id;
    const order = state.orders.find((o) => o.id === wanted);
    if (!id || !email.trim()) { setError("Enter both your order number and the email used at checkout."); return; }
    if (!order || order.email.toLowerCase() !== email.trim().toLowerCase()) { setError("We could not find an order with that number and email. Check both and try again."); setFound(null); return; }
    setError("");
    setFound(order.id);
    track("feature", "track-order");
  };

  return (
    <div className={`${styles.wrap} ${styles.track} ${styles.reveal}`}>
      <div><p className={ui.eyebrow}>Delivery</p><h1>Track an <em className={ui.serif}>order</em></h1></div>
      <form className={styles.lookup} onSubmit={lookup} noValidate>
        <label className={ui.field}><span className={ui.label}>Order number</span><input className={ui.input} value={number} onChange={(e) => setNumber(e.target.value)} placeholder="VO-10240" data-testid="track-number" autoComplete="off" /></label>
        <label className={ui.field}><span className={ui.label}>Email</span><input className={ui.input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" data-testid="track-email" autoComplete="email" /></label>
        <button type="submit" className={`${ui.btn} ${ui.primary}`} data-testid="track-submit">Find order</button>
      </form>
      <p role="alert" className={ui.error} data-testid="track-error">{error}</p>
      {selected ? <OrderView order={selected} /> : null}
      <section aria-labelledby="mine-h" style={{ display: "grid", gap: "1rem" }}>
        <h2 id="mine-h" style={{ fontSize: "1.4rem" }}>Your orders this session</h2>
        {mine.length ? mine.filter((o) => o.id !== selected?.id).map((o) => <OrderView key={o.id} order={o} />) : (
          <div className={styles.empty} data-testid="track-empty"><h3>No orders yet.</h3><p>Place an order and it will appear here, updating as the business packs and ships it.</p></div>
        )}
      </section>
    </div>
  );
}
