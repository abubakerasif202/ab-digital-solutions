"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { aud } from "../../../_shared/format";
import { useNow } from "../../../_shared/hooks";
import { useApp } from "../ctx";
import { EXPRESS_SHIPPING, STANDARD_SHIPPING, STATES, placeOrder, priceCart, validateCheckout, variantStock } from "../logic";
import { latency, patch, run } from "../store";
import type { CheckoutDetails, ShippingMethod, VantaState } from "../types";
import ui from "../ui/ui.module.css";
import styles from "./customer.module.css";

interface Props {
  state: VantaState;
  method: ShippingMethod;
  onMethod: (m: ShippingMethod) => void;
  onPlaced: (orderId: string) => void;
  onShop: () => void;
}

const BLANK: CheckoutDetails = { email: "", name: "", phone: "", line1: "", suburb: "", state: "NSW", postcode: "", cardNumber: "", expiry: "", cvc: "" };

export function Checkout({ state, method, onMethod, onPlaced, onShop }: Props) {
  const { track } = useApp();
  const now = useNow();
  const [d, setD] = useState<CheckoutDetails>(BLANK);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ kind: "declined" | "stock" | "promo" | "other"; message: string; issues: string[] } | null>(null);
  const pricing = priceCart(state, state.cart, state.promoCode, method, now);

  if (!state.cart.length && !busy) {
    return (
      <div className={styles.wrap}><div className={styles.empty} style={{ marginTop: "2rem" }} data-testid="checkout-empty">
        <h1>Nothing to check out.</h1><p>Your cart is empty.</p>
        <button type="button" className={`${ui.btn} ${ui.primary}`} onClick={onShop}>Browse the collection</button>
      </div></div>
    );
  }

  const set = (key: keyof CheckoutDetails) => (e: { target: { value: string } }) => {
    setD((prev) => ({ ...prev, [key]: e.target.value }));
    if (errors[key]) setErrors((prev) => { const next = { ...prev }; delete next[key]; return next; });
  };
  const fmtCard = (v: string) => v.replace(/\D/g, "").slice(0, 19).replace(/(.{4})/g, "$1 ").trim();
  const fmtExpiry = (v: string) => { const x = v.replace(/\D/g, "").slice(0, 4); return x.length > 2 ? `${x.slice(0, 2)}/${x.slice(2)}` : x; };

  const fixCart = () => {
    patch((s) => ({
      ...s,
      cart: s.cart
        .map((l) => {
          const p = s.products.find((x) => x.id === l.productId);
          return p ? { ...l, qty: Math.min(l.qty, variantStock(p, l.colourId, l.optionId)) } : { ...l, qty: 0 };
        })
        .filter((l) => l.qty > 0),
    }));
    setAlert(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setAlert(null);
    const found = validateCheckout(d, Date.now());
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`co-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    setBusy(true);
    await latency(700, 1300);
    const result = run((s, at) => placeOrder(s, d, method, at));
    setBusy(false);
    if (result.ok) {
      track("complete", "order-placed");
      onPlaced(result.order.id);
      return;
    }
    if (result.fields && Object.keys(result.fields).length) setErrors(result.fields);
    setAlert({ kind: result.error === "declined" || result.error === "stock" || result.error === "promo" ? result.error : "other", message: result.message, issues: result.issues ?? [] });
  };

  const field = (key: keyof CheckoutDetails, label: string, props: Record<string, string | number | undefined> = {}, fmt?: (v: string) => string) => (
    <label className={ui.field} key={key}>
      <span className={ui.label}>{label}</span>
      <input id={`co-${key}`} className={ui.input} value={d[key]} onChange={fmt ? (e) => set(key)({ target: { value: fmt(e.target.value) } }) : set(key)}
        aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `co-${key}-err` : undefined} data-testid={`co-${key}`} {...props} />
      {errors[key] ? <span id={`co-${key}-err`} className={ui.error} role="alert">{errors[key]}</span> : null}
    </label>
  );

  return (
    <div className={`${styles.wrap} ${styles.reveal}`}>
      <div className={styles.shopHead}><p className={ui.eyebrow}>Checkout</p><h1>Almost <em className={ui.serif}>yours.</em></h1></div>
      <div className={styles.checkout}>
        <form className={styles.form} onSubmit={submit} noValidate aria-busy={busy}>
          {alert ? (
            <div className={styles.alert} role="alert" data-testid="checkout-alert" data-kind={alert.kind}>
              <b>{alert.kind === "declined" ? "Your card was declined." : alert.kind === "stock" ? "Stock changed while you were checking out." : alert.message}</b>
              {alert.kind === "declined" ? <p>{alert.message} Try another card number, such as 4242 4242 4242 4242.</p> : null}
              {alert.issues.length ? <ul>{alert.issues.map((i) => <li key={i}>{i}</li>)}</ul> : null}
              {alert.kind === "stock" ? <button type="button" className={`${ui.btn} ${ui.small}`} onClick={fixCart} data-testid="fix-cart">Update my cart to what is available</button> : null}
              {alert.kind === "promo" ? <button type="button" className={`${ui.btn} ${ui.small}`} onClick={() => { patch((s) => ({ ...s, promoCode: null })); setAlert(null); }}>Remove the promo code</button> : null}
            </div>
          ) : null}

          <section className={styles.formCard} aria-labelledby="co-contact">
            <h2 id="co-contact">Contact</h2>
            <div className={ui.grid2}>
              {field("name", "Full name", { autoComplete: "name" })}
              {field("email", "Email", { type: "email", autoComplete: "email", placeholder: "you@example.com" })}
            </div>
            {field("phone", "Mobile (optional)", { type: "tel", autoComplete: "tel", placeholder: "0400 000 123" })}
          </section>

          <section className={styles.formCard} aria-labelledby="co-addr">
            <h2 id="co-addr">Delivery address</h2>
            {field("line1", "Street address", { autoComplete: "address-line1", placeholder: "12 Crown Street" })}
            <div className={ui.grid3}>
              {field("suburb", "Suburb", { autoComplete: "address-level2" })}
              <label className={ui.field}><span className={ui.label}>State</span>
                <select id="co-state" className={ui.select} value={d.state} onChange={set("state")} data-testid="co-state">{STATES.map((s) => <option key={s}>{s}</option>)}</select>
              </label>
              {field("postcode", "Postcode", { inputMode: "numeric", maxLength: 4, autoComplete: "postal-code" })}
            </div>
          </section>

          <fieldset className={styles.formCard} style={{ margin: 0 }}>
            <legend style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>Shipping method</legend>
            <h2 aria-hidden="true">Shipping</h2>
            <label className={styles.radio}><input type="radio" name="co-ship" checked={method === "standard"} onChange={() => { onMethod("standard"); track("feature", "shipping-method"); }} data-testid="co-ship-standard" /><span>Standard, 3 to 6 business days<small>Free over $150 or with FREESHIP</small></span><b className={ui.mono}>{aud(STANDARD_SHIPPING)}</b></label>
            <label className={styles.radio}><input type="radio" name="co-ship" checked={method === "express"} onChange={() => { onMethod("express"); track("feature", "shipping-method"); }} data-testid="co-ship-express" /><span>Express, 1 to 2 business days<small>Tracked, signature on delivery</small></span><b className={ui.mono}>{aud(EXPRESS_SHIPPING)}</b></label>
          </fieldset>

          <section className={styles.formCard} aria-labelledby="co-pay">
            <h2 id="co-pay">Payment</h2>
            <p className={styles.demoOnly}>Demo only: no payment is taken. Use 4242 4242 4242 4242 to succeed or 4000 0000 0000 0002 to see a declined card.</p>
            {field("cardNumber", "Card number", { inputMode: "numeric", autoComplete: "cc-number", placeholder: "4242 4242 4242 4242" }, fmtCard)}
            <div className={ui.grid2}>
              {field("expiry", "Expiry (MM/YY)", { inputMode: "numeric", autoComplete: "cc-exp", placeholder: "12/30" }, fmtExpiry)}
              {field("cvc", "CVC", { inputMode: "numeric", autoComplete: "cc-csc", maxLength: 4, placeholder: "123" })}
            </div>
          </section>

          <button type="submit" className={`${ui.btn} ${ui.primary}`} style={{ minHeight: 56 }} disabled={busy} data-testid="checkout-submit">
            {busy ? <><span className={ui.spinner} aria-hidden="true" /> Processing payment…</> : `Place order · ${aud(pricing.total)}`}
          </button>
          <p role="status" className={ui.srOnly}>{busy ? "Processing your payment" : ""}</p>
        </form>

        <aside className={styles.summary} aria-label="Order summary">
          <h2 style={{ fontSize: "1.2rem" }}>Order summary</h2>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.7rem" }}>
            {pricing.lines.map((l) => (
              <li key={l.key} style={{ display: "flex", justifyContent: "space-between", gap: "1rem", fontSize: "0.9375rem" }}>
                <span>{l.qty} × {l.name}<br /><span className={styles.cartMeta}>{l.colourName}{l.optionLabel !== "Standard" ? ` · ${l.optionLabel}` : ""}</span></span>
                <span className={ui.mono}>{aud(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className={styles.sumRows}>
            <div><span>Subtotal</span><span className={ui.mono}>{aud(pricing.subtotal)}</span></div>
            {pricing.discount > 0 ? <div className={styles.discount}><span>{pricing.promo?.code}</span><span className={ui.mono}>−{aud(pricing.discount)}</span></div> : null}
            <div><span>Shipping</span><span className={ui.mono}>{pricing.shipping === 0 ? "Free" : aud(pricing.shipping)}</span></div>
            <div className={styles.total}><span>Total</span><span className={ui.mono} data-testid="checkout-total">{aud(pricing.total)}</span></div>
            <p className={styles.note}>Includes {aud(pricing.gst)} GST.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
