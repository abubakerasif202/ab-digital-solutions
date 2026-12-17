"use client";

import { useState } from "react";
import { ACTIVE, advanceOrder, cancelOrder, customerStatusLabel, markPaid, nextAction, refundOrder, STATUS_LABEL, acknowledgeOrders } from "../orders";
import { patchUi, store, update, useUi } from "../store";
import { useApp } from "../ctx";
import type { Channel, Order, OrderStatus } from "../types";
import { Modal } from "../ui/Modal";
import { Ago, Badge } from "../ui/bits";
import { aud, cx, dateTimeOf } from "../../../_shared/format";
import a from "./admin.module.css";
import s from "../ui/shared.module.css";

const STATUS_FILTERS: (OrderStatus | "all" | "active")[] = ["all", "active", "received", "preparing", "ready", "completed", "cancelled"];
const CHANNELS: (Channel | "all")[] = ["all", "dine-in", "pickup", "delivery"];
const REASONS = ["Out of an ingredient", "Kitchen too busy", "Customer asked to cancel", "Delivery address out of range"];

function tone(o: Order) {
  return o.status === "completed" ? "ok" : o.status === "cancelled" || o.status === "rejected" ? "bad" : "info";
}

function OrderDetail({ order, onClose }: { order: Order; onClose: () => void }) {
  const { track } = useApp();
  const [reason, setReason] = useState(REASONS[0]);
  const [showDocket, setShowDocket] = useState(false);
  const action = nextAction(order);
  const open = ACTIVE.includes(order.status);

  return (
    <Modal title={`Order ${order.number}`} onClose={onClose} wide testId="order-detail">
      <div className={a.actions}>
        <Badge tone={tone(order)}>{STATUS_LABEL[order.status]}</Badge>
        <Badge tone={order.payment === "paid" ? "ok" : order.payment === "refunded" ? "bad" : "warn"}>{order.payment === "paid" ? "Paid" : order.payment === "refunded" ? "Refunded" : "Unpaid"}</Badge>
        <Badge>{order.channel}</Badge>
        <span className={a.statSub}>Placed {dateTimeOf(order.placedAt)}</span>
      </div>
      <p style={{ margin: 0 }}>
        {order.customer.name} &middot; {order.customer.phone} &middot; {order.customer.email}
        {order.address ? ` · ${order.address.street}, ${order.address.suburb} ${order.address.postcode}` : ""}
      </p>
      <ul className={a.list}>
        {order.items.map((l) => (
          <li key={l.id} className={a.feedItem}>
            <span>
              {l.qty} &times; {l.name}
              <span className={a.mods} style={{ display: "block", color: "var(--muted)", fontSize: "0.875rem" }}>
                {[l.choice, ...l.extras, ...l.diet, l.note && `Note: ${l.note}`].filter(Boolean).join(" · ")}
              </span>
            </span>
            <span>{aud(l.unit * l.qty)}</span>
          </li>
        ))}
      </ul>
      {order.notes && <p className={cx(a.msg, a.warnMsg)}>Order note: {order.notes}</p>}
      <p className={a.mono} style={{ margin: 0 }}>
        Subtotal {aud(order.subtotal)}
        {order.discount > 0 ? ` · Promo −${aud(order.discount)}` : ""}
        {order.deliveryFee > 0 ? ` · Delivery ${aud(order.deliveryFee)}` : ""} · <strong>Total {aud(order.total)}</strong>
      </p>
      {order.cancelReason && <p className={a.msg}>Reason: {order.cancelReason}</p>}

      <div className={a.actions}>
        {open && action && (
          <button
            type="button"
            className={cx(s.btn, s.ember)}
            onClick={() => {
              update((st, now) => advanceOrder(st, order.id, now));
              track("feature", "order-status");
            }}
            data-testid={`order-advance-${order.id}`}
          >
            {order.status === "received" ? "Accept and start" : action}
          </button>
        )}
        {order.payment === "unpaid" && order.status !== "cancelled" && order.status !== "rejected" && (
          <button type="button" className={s.btn} onClick={() => update((st, now) => markPaid(st, order.id, now))} data-testid={`order-paid-${order.id}`}>
            Mark paid
          </button>
        )}
        {order.payment === "paid" && (
          <button type="button" className={cx(s.btn, s.ghost)} onClick={() => update((st, now) => refundOrder(st, order.id, now))} data-testid={`order-refund-${order.id}`}>
            Refund
          </button>
        )}
        <button type="button" className={cx(s.btn, s.ghost)} onClick={() => setShowDocket((v) => !v)} aria-expanded={showDocket}>
          {showDocket ? "Hide docket" : "Print docket"}
        </button>
      </div>

      {open && (
        <div className={a.actions}>
          <div className={s.field} style={{ minWidth: "14rem" }}>
            <label className={s.label} htmlFor="cancel-reason">
              Reason
            </label>
            <select id="cancel-reason" className={s.input} value={reason} onChange={(e) => setReason(e.target.value)}>
              {REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
          <button type="button" className={cx(s.btn, s.danger)} onClick={() => update((st, now) => cancelOrder(st, order.id, order.status === "received" ? "rejected" : "cancelled", reason, now))} data-testid={`order-cancel-${order.id}`}>
            {order.status === "received" ? "Reject order" : "Cancel order"}
          </button>
        </div>
      )}

      {showDocket && (
        <div className={a.docket} data-testid="docket" aria-label="Docket preview">
          <strong>EMBER &amp; OLIVE</strong>
          <span>
            {order.number} &middot; {order.channel.toUpperCase()}
          </span>
          <span>{dateTimeOf(order.placedAt)}</span>
          <hr />
          {order.items.map((l) => (
            <span key={l.id}>
              {l.qty}x {l.name}
              {l.choice ? ` (${l.choice})` : ""}
              {l.extras.length ? ` + ${l.extras.join(", ")}` : ""}
              {l.diet.length ? ` !! ${l.diet.join(", ").toUpperCase()}` : ""}
            </span>
          ))}
          <hr />
          <span>TOTAL {aud(order.total)}</span>
          <span>{order.payment === "paid" ? "PAID" : "TO PAY"}</span>
        </div>
      )}
    </Modal>
  );
}

export function Orders() {
  const state = store.use();
  const ui = useUi();
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]>("all");
  const [channel, setChannel] = useState<(typeof CHANNELS)[number]>("all");

  const rows = state.orders.filter((o) => {
    if (status === "active" ? !ACTIVE.includes(o.status) : status === "cancelled" ? o.status !== "cancelled" && o.status !== "rejected" : status !== "all" && o.status !== status) return false;
    return channel === "all" || o.channel === channel;
  });
  const selected = state.orders.find((o) => o.id === ui.adminOrderId);

  const open = (o: Order) => {
    patchUi({ adminOrderId: o.id });
    if (o.fresh) update((st) => acknowledgeOrders(st));
  };

  return (
    <>
      <div className={a.head}>
        <div>
          <h1 className={a.h1}>
            All <em>orders</em>
          </h1>
          <p className={a.sub}>{rows.length} shown. New website orders appear here the moment they are placed.</p>
        </div>
      </div>
      <div className={a.filters} role="group" aria-label="Filter by status">
        {STATUS_FILTERS.map((f) => (
          <button key={f} type="button" className={cx(s.chip, status === f && s.chipOn)} aria-pressed={status === f} onClick={() => setStatus(f)} data-testid={`orders-status-${f}`}>
            {f === "all" ? "All" : f === "active" ? "Active" : f === "cancelled" ? "Cancelled" : STATUS_LABEL[f]}
          </button>
        ))}
      </div>
      <div className={a.filters} role="group" aria-label="Filter by channel">
        {CHANNELS.map((c) => (
          <button key={c} type="button" className={cx(s.chip, channel === c && s.chipOn)} aria-pressed={channel === c} onClick={() => setChannel(c)}>
            {c === "all" ? "All channels" : c}
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <div className={a.empty} data-testid="orders-empty">
          No orders match those filters.
        </div>
      ) : (
        <div className={a.panel}>
          <div className={a.scroll}>
            <table className={a.table}>
              <caption className={s.sr}>Orders</caption>
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Channel</th>
                  <th scope="col">Status</th>
                  <th scope="col">Total</th>
                  <th scope="col">Placed</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id} data-testid={`order-row-${o.id}`}>
                    <td>
                      <button type="button" className={a.rowBtn} onClick={() => open(o)} data-testid={`order-open-${o.id}`}>
                        {o.number}
                      </button>
                      {o.fresh && <Badge tone="info">New</Badge>}
                    </td>
                    <td>{o.customer.name}</td>
                    <td>{o.channel}</td>
                    <td>
                      <Badge tone={tone(o)}>{customerStatusLabel(o)}</Badge>
                    </td>
                    <td className={a.mono}>{aud(o.total)}</td>
                    <td>
                      <Ago ts={o.placedAt} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {selected && <OrderDetail key={selected.id} order={selected} onClose={() => patchUi({ adminOrderId: null })} />}
    </>
  );
}
