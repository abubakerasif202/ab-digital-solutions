"use client";

import { useState } from "react";
import { customerStatusLabel, findOrderByNumber, STATUS_LABEL } from "../orders";
import type { Order, OrderStatus } from "../types";
import { slotLabel } from "../time";
import { useApp } from "../ctx";
import { patchUi, store, useUi } from "../store";
import { Ago, Badge, Field, Until } from "../ui/bits";
import { aud, cx, timeOf } from "../../../_shared/format";
import s from "../ui/shared.module.css";
import m from "./menu.module.css";
import f from "./flow.module.css";

const FLOW: OrderStatus[] = ["received", "preparing", "ready", "completed"];

function Timeline({ order }: { order: Order }) {
  const idx = FLOW.indexOf(order.status);
  return (
    <>
      <ol className={f.steps} aria-label="Order progress">
        {FLOW.map((st, i) => {
          const done = idx > i || order.status === "completed";
          const now = idx === i && order.status !== "completed";
          const label = st === "ready" ? (order.channel === "delivery" ? "Out for delivery" : "Ready for pickup") : STATUS_LABEL[st];
          return (
            <li key={st} className={cx(f.step, done && f.stepDone, now && f.stepNow)} aria-current={now ? "step" : undefined}>
              <span className={f.node} aria-hidden="true">
                {done ? "\u2713" : i + 1}
              </span>
              <span>{label}</span>
              {order.timeline.find((t) => t.status === st) && <small>{timeOf(order.timeline.find((t) => t.status === st)!.at)}</small>}
            </li>
          );
        })}
      </ol>
      <div className={f.bar} aria-hidden="true">
        <div className={f.barFill} style={{ transform: `scaleX(${Math.max(0.08, (idx + (order.status === "completed" ? 0 : 0.5)) / 3)})` }} />
      </div>
    </>
  );
}

export function OrderView({ order }: { order: Order }) {
  const closed = order.status === "cancelled" || order.status === "rejected";
  return (
    <div className={f.card} data-testid={`order-view-${order.id}`}>
      <div className={f.row} style={{ justifyContent: "space-between" }}>
        <h2>Order {order.number}</h2>
        <span data-testid={`order-status-${order.id}`}>
          <Badge tone={closed ? "bad" : order.status === "completed" ? "ok" : "info"}>{closed ? STATUS_LABEL[order.status] : customerStatusLabel(order)}</Badge>
        </span>
      </div>
      {closed ? (
        <p className={m.warnBox} role="status">
          {order.status === "rejected" ? "The kitchen couldn't take this order." : "This order was cancelled."} {order.cancelReason ? `Reason: ${order.cancelReason}. ` : ""}
          {order.payment === "refunded" ? "Your payment has been refunded." : ""}
        </p>
      ) : (
        <>
          <Timeline order={order} />
          <p className={f.eta} aria-live="polite">
            {order.status === "completed" ? "Enjoy your meal." : order.slot ? `Scheduled for ${slotLabel(order.slot)}` : <>Ready in about <Until ts={order.etaAt} /></>}
          </p>
        </>
      )}
      <ul className={f.sum}>
        {order.items.map((l) => (
          <li key={l.id}>
            <span>
              {l.qty} &times; {l.name}
              {(l.choice || l.extras.length > 0) && <small>{[l.choice, ...l.extras].filter(Boolean).join(", ")}</small>}
            </span>
            <span>{aud(l.unit * l.qty)}</span>
          </li>
        ))}
      </ul>
      <dl className={m.totals}>
        {order.discount > 0 && (
          <div>
            <dt>Promo {order.promo}</dt>
            <dd>&minus;{aud(order.discount)}</dd>
          </div>
        )}
        {order.deliveryFee > 0 && (
          <div>
            <dt>Delivery</dt>
            <dd>{aud(order.deliveryFee)}</dd>
          </div>
        )}
        <div className={m.grand}>
          <dt>Total ({order.payment === "paid" ? "paid" : order.payment === "refunded" ? "refunded" : "pay on pickup"})</dt>
          <dd>{aud(order.total)}</dd>
        </div>
      </dl>
      <p className={s.hint}>
        Placed <Ago ts={order.placedAt} />. {order.channel === "delivery" && order.address ? `Delivering to ${order.address.street}, ${order.address.suburb}.` : "Pickup from 41 Darley Lane, Newtown."}
      </p>
    </div>
  );
}

export function Track() {
  const ui = useUi();
  const state = store.use();
  const { track, onViewChange } = useApp();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const order = state.orders.find((o) => o.id === ui.orderId);
  const mine = state.mine.map((id) => state.orders.find((o) => o.id === id)).filter((o): o is Order => Boolean(o));

  function lookup(event: React.FormEvent) {
    event.preventDefault();
    const found = findOrderByNumber(store.get(), text);
    if (!found) {
      setError("We can't find that order number. It looks like EO-1044.");
      return;
    }
    setError("");
    patchUi({ orderId: found.id });
    track("feature", "order-tracking");
  }

  return (
    <section className={f.page} aria-labelledby="tr-h">
      <h1 id="tr-h" className={f.title}>
        Track your <em>order</em>
      </h1>
      <p className={f.sub}>Updates arrive as the kitchen works. Open the admin view in another tab and watch it move.</p>
      <div className={f.cols}>
        <div className={f.track}>
          {order ? (
            <OrderView order={order} />
          ) : (
            <div className={m.empty} data-testid="track-empty">
              <h3>No order selected</h3>
              <p>Enter an order number, or place an order from the menu.</p>
            </div>
          )}
        </div>
        <div style={{ display: "grid", gap: "1rem" }}>
          <form className={f.card} onSubmit={lookup} noValidate>
            <h2>Find an order</h2>
            <div className={f.lookup}>
              <Field label="Order number" error={error}>
                {(p) => <input {...p} className={s.input} value={text} onChange={(e) => setText(e.target.value)} placeholder="EO-1031" data-testid="track-lookup" />}
              </Field>
              <button type="submit" className={s.btn} data-testid="track-find">
                Find
              </button>
            </div>
          </form>
          <div className={f.card}>
            <h2>Your recent orders</h2>
            {mine.length === 0 ? (
              <p className={s.hint}>Orders you place in this demo appear here.</p>
            ) : (
              <ul className={f.recent}>
                {mine.map((o) => (
                  <li key={o.id}>
                    <button type="button" className={f.recentBtn} onClick={() => patchUi({ orderId: o.id })} aria-current={o.id === ui.orderId}>
                      <span>
                        {o.number} &middot; {aud(o.total)}
                      </span>
                      <Badge tone={o.status === "completed" ? "ok" : "info"}>{customerStatusLabel(o)}</Badge>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" className={s.link} onClick={() => { patchUi({ adminTab: "kitchen" }); onViewChange("admin"); }} data-testid="track-open-admin">
              Open in admin
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Confirmed() {
  const ui = useUi();
  const state = store.use();
  const { onViewChange } = useApp();
  const order = state.orders.find((o) => o.id === ui.orderId);
  if (!order) {
    return (
      <section className={f.page}>
        <div className={m.empty}>
          <h3>Nothing to confirm</h3>
          <button type="button" className={s.btn} onClick={() => patchUi({ tab: "menu" })}>
            Back to the menu
          </button>
        </div>
      </section>
    );
  }
  return (
    <section className={f.page} aria-labelledby="cf-h">
      <div className={cx(f.card, f.done)} data-testid="order-confirmed">
        <div className={f.tick} aria-hidden="true">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </div>
        <h1 id="cf-h" className={f.title} tabIndex={-1} data-autofocus>
          Thank you, <em>{order.customer.name.split(" ")[0]}</em>
        </h1>
        <p className={f.orderNo} data-testid="order-number">
          {order.number}
        </p>
        <p className={f.sub}>
          {order.payment === "paid" ? "Payment received (demo only: no payment is taken). " : "Pay when you collect. "}
          The kitchen has your order and the fire is lit.
        </p>
        <div className={f.row} style={{ justifyContent: "center" }}>
          <button type="button" className={cx(s.btn, s.ember)} onClick={() => patchUi({ tab: "track" })} data-testid="confirm-track">
            Track this order
          </button>
          <button
            type="button"
            className={s.btn}
            onClick={() => {
              patchUi({ adminTab: "kitchen" });
              onViewChange("admin");
            }}
            data-testid="confirm-watch"
          >
            Watch it arrive in the kitchen
          </button>
          <button type="button" className={cx(s.btn, s.ghost)} onClick={() => patchUi({ tab: "menu" })}>
            Order more
          </button>
        </div>
      </div>
    </section>
  );
}
