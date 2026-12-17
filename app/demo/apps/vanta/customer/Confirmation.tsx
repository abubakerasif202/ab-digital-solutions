"use client";

import { aud, dateTimeOf } from "../../../_shared/format";
import { useApp } from "../ctx";
import type { VantaState } from "../types";
import { ArrowIcon, CheckIcon } from "../ui/icons";
import ui from "../ui/ui.module.css";
import styles from "./customer.module.css";

interface Props { state: VantaState; orderId: string; onTrack: (id: string) => void; onShop: () => void }

export function Confirmation({ state, orderId, onTrack, onShop }: Props) {
  const { goAdmin } = useApp();
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) {
    return <div className={styles.wrap}><div className={styles.empty} style={{ marginTop: "2rem" }}><h1>We could not find that order.</h1><button type="button" className={`${ui.btn} ${ui.primary}`} onClick={onShop}>Back to the collection</button></div></div>;
  }
  return (
    <div className={`${styles.wrap} ${styles.reveal}`}>
      <div className={styles.confirm} data-testid="confirmation">
        <div className={styles.tick}><CheckIcon /></div>
        <p className={ui.eyebrow}>Order confirmed · {dateTimeOf(order.placedAt)}</p>
        <h1>Thank you, <em className={ui.serif}>{order.name.split(" ")[0]}.</em></h1>
        <p className={styles.lede}>Your order number is <b className={ui.mono} data-testid="order-number">{order.id}</b>. A confirmation would be sent to {order.email}. (This is a demo, so no email is sent and no payment was taken.)</p>
        <div className={styles.orderCard}>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.6rem" }}>
            {order.lines.map((l) => (
              <li key={`${l.sku}`} style={{ display: "flex", justifyContent: "space-between", gap: "1rem" }}><span>{l.qty} × {l.name} <span className={styles.cartMeta}>({l.variantLabel})</span></span><span className={ui.mono}>{aud(l.unitPrice * l.qty)}</span></li>
            ))}
          </ul>
          <div className={styles.sumRows}>
            {order.discount > 0 ? <div className={styles.discount}><span>Discount {order.promoCode}</span><span className={ui.mono}>−{aud(order.discount)}</span></div> : null}
            <div><span>Shipping ({order.method})</span><span className={ui.mono}>{order.shipping ? aud(order.shipping) : "Free"}</span></div>
            <div className={styles.total}><span>Total paid (GST incl.)</span><span className={ui.mono}>{aud(order.total)}</span></div>
          </div>
        </div>
        <div className={styles.bridge}>
          <h2 style={{ fontSize: "1.4rem" }}>Behind the counter</h2>
          <p style={{ color: "var(--v-silver)" }}>Your order has just landed in the business. Stock has dropped, today&apos;s revenue has moved and a fulfilment task is waiting.</p>
          <div className={styles.ctaRow}>
            <button type="button" className={`${ui.btn} ${ui.signal}`} onClick={goAdmin} data-testid="see-dashboard">See it in the business dashboard <ArrowIcon /></button>
            <button type="button" className={ui.btn} onClick={() => onTrack(order.id)} data-testid="track-this-order">Track this order</button>
            <button type="button" className={ui.btn} onClick={onShop}>Keep shopping</button>
          </div>
        </div>
      </div>
    </div>
  );
}
