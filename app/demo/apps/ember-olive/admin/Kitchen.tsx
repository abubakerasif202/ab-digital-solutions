"use client";

import { useEffect, useState } from "react";
import { advanceOrder, nextAction, tickLine } from "../orders";
import { patchUi, store, update } from "../store";
import { useApp } from "../ctx";
import type { Order, OrderStatus } from "../types";
import { Elapsed } from "../ui/bits";
import { cx, timeOf } from "../../../_shared/format";
import { useNow } from "../../../_shared/hooks";
import a from "./admin.module.css";
import s from "../ui/shared.module.css";

const COLS: { status: OrderStatus; title: string; bump: string }[] = [
  { status: "received", title: "New", bump: "Start cooking" },
  { status: "preparing", title: "Cooking", bump: "Send to the pass" },
  { status: "ready", title: "Pass", bump: "" },
];

function Ticket({ order, bump }: { order: Order; bump: string }) {
  const { track, onViewChange } = useApp();
  const now = useNow();
  const mins = now ? (now - order.placedAt) / 60000 : 0;
  const urgency = mins > 20 ? a.tLate : mins > 12 ? a.tWarn : a.tOk;
  const allDone = order.items.every((l) => order.ticks[l.id]);
  const label = bump || nextAction(order) || "Done";

  return (
    <li className={cx(a.ticket, urgency)} data-testid={`kitchen-ticket-${order.id}`}>
      <div className={a.tHead}>
        <span className={a.tNo}>{order.number}</span>
        <span className={a.timer} aria-label="Time since the order was placed">
          <Elapsed since={order.placedAt} />
        </span>
      </div>
      <div className={a.actions} style={{ fontSize: "0.875rem", color: "var(--muted)" }}>
        <span>
          {order.channel}
          {order.slot ? ` · for ${timeOf(order.slot)}` : ""}
        </span>
        <span>&middot; {order.customer.name}</span>
        {order.payment === "unpaid" && <span className={a.allergy}>UNPAID</span>}
      </div>
      <ul className={a.items}>
        {order.items.map((l) => {
          const done = Boolean(order.ticks[l.id]);
          const allergy = l.diet.some((d) => /allerg/i.test(d));
          return (
            <li key={l.id}>
              <button type="button" className={cx(a.itemBtn, done && a.itemDone)} aria-pressed={done} onClick={() => update((st) => tickLine(st, order.id, l.id))} data-testid={`kitchen-tick-${order.id}-${l.id}`}>
                <span className={cx(a.box, done && a.boxOn)} aria-hidden="true">
                  {done ? "\u2713" : ""}
                </span>
                <span>
                  {l.qty} &times; {l.name}
                  {(l.choice || l.extras.length > 0) && <span className={a.mods}>{[l.choice, ...l.extras].filter(Boolean).join(", ")}</span>}
                  {l.diet.length > 0 && <span className={a.mods}>{l.diet.join(", ")}</span>}
                  {l.note && <span className={a.mods}>Note: {l.note}</span>}
                  {allergy && <span className={a.allergy}>ALLERGY</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {order.notes && <p className={cx(a.msg, a.warnMsg)}>{order.notes}</p>}
      <button
        type="button"
        className={cx(s.btn, s.ember, a.bump)}
        onClick={() => {
          update((st, at) => advanceOrder(st, order.id, at));
          track("feature", "kitchen-display");
          if (order.status === "ready") track("complete", "order-completed");
        }}
        data-testid={`kitchen-advance-${order.id}`}
      >
        {label}
        {allDone && order.status === "preparing" ? " (all items ready)" : ""}
      </button>
      <button
        type="button"
        className={s.link}
        onClick={() => {
          patchUi({ tab: "track", orderId: order.id });
          onViewChange("customer");
        }}
      >
        Customer tracking
      </button>
    </li>
  );
}

export function Kitchen() {
  const state = store.use();
  const [full, setFull] = useState(false);
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFull(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [full]);
  const active = state.orders.filter((o) => o.status === "received" || o.status === "preparing" || o.status === "ready").sort((x, y) => x.placedAt - y.placedAt);

  const body = (
    <>
      <div className={a.head}>
        <div>
          <h1 className={a.h1}>
            Kitchen <em>display</em>
          </h1>
          <p className={a.sub}>Tap items as they are plated. Tickets turn amber after 12 minutes and red after 20.</p>
        </div>
        <button type="button" className={cx(s.btn, s.ghost)} onClick={() => setFull((v) => !v)} aria-pressed={full} data-testid="kitchen-fullscreen" data-autofocus={full ? true : undefined}>
          {full ? "Exit full screen" : "Full screen"}
        </button>
      </div>
      {active.length === 0 && (
        <div className={a.empty} data-testid="kitchen-empty">
          All caught up. New orders land here the second they are placed.
        </div>
      )}
      <div className={a.kds}>
        {COLS.map((col) => {
          const list = active.filter((o) => o.status === col.status);
          return (
            <section key={col.status} className={a.col} aria-label={`${col.title} tickets`}>
              <div className={a.colHead}>
                <span>{col.title}</span>
                <span className={a.mono}>{list.length}</span>
              </div>
              <ul className={a.list} data-testid={`kitchen-col-${col.status}`}>
                {list.map((o) => (
                  <Ticket key={o.id} order={o} bump={col.bump} />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );

  if (full) {
    return (
      <div
        className={a.kdsFull}
        role="region"
        aria-label="Kitchen display, full screen"
      >
        <div style={{ display: "grid", gap: "1.25rem" }}>{body}</div>
      </div>
    );
  }
  return body;
}
