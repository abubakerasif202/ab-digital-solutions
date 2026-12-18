"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { aud } from "../../../_shared/format";
import { useNow } from "../../../_shared/hooks";
import { Stage3D } from "../art/Stage3D";
import { useApp } from "../ctx";
import { EXPRESS_SHIPPING, FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING, evaluatePromo, normaliseCode, priceCart, variantStock } from "../logic";
import { patch } from "../store";
import type { ShippingMethod, VantaState } from "../types";
import { Drawer } from "../ui/Drawer";
import ui from "../ui/ui.module.css";
import styles from "./customer.module.css";

interface Props {
  open: boolean;
  state: VantaState;
  method: ShippingMethod;
  onMethod: (m: ShippingMethod) => void;
  onClose: () => void;
  onCheckout: () => void;
  onShop: () => void;
}

export function CartDrawer({ open, state, method, onMethod, onClose, onCheckout, onShop }: Props) {
  const { track } = useApp();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const now = useNow();
  const pricing = priceCart(state, state.cart, state.promoCode, method, now);
  const blocked = pricing.issues.length > 0;

  const setQty = (index: number, qty: number) => patch((s) => ({ ...s, cart: qty < 1 ? s.cart.filter((_, i) => i !== index) : s.cart.map((l, i) => (i === index ? { ...l, qty } : l)) }));
  const remove = (index: number) => setQty(index, 0);

  const applyCode = (event: FormEvent) => {
    event.preventDefault();
    const normal = normaliseCode(code);
    if (!normal) { setError("Enter a promo code first."); return; }
    const subtotal = priceCart(state, state.cart, null, method, Date.now()).subtotal;
    const result = evaluatePromo(state.promos, state.orders, normal, subtotal, Date.now());
    if (!result.ok) { setError(result.error); return; }
    setError("");
    setCode("");
    patch((s) => ({ ...s, promoCode: result.promo.code }));
    track("feature", "promo-code");
  };

  return (
    <Drawer open={open} onClose={onClose} title="Your cart" testId="cart-drawer"
      footer={state.cart.length ? (
        <>
          <button type="button" className={`${ui.btn} ${ui.primary} ${ui.block}`} disabled={blocked} onClick={onCheckout} data-testid="go-checkout">Checkout · {aud(pricing.total)}</button>
          {blocked ? <p className={styles.warn} role="alert">Fix the highlighted items before checking out.</p> : <p className={styles.note}>Demo only: no payment is taken.</p>}
        </>
      ) : null}>
      {state.cart.length === 0 ? (
        <div className={styles.empty} data-testid="cart-empty" style={{ border: 0 }}>
          <h3>Your cart is empty.</h3>
          <p>Add something you would like to keep.</p>
          <button type="button" className={`${ui.btn} ${ui.primary}`} onClick={() => { onClose(); onShop(); }}>Browse the collection</button>
        </div>
      ) : (
        <>
          <div style={{ display: "grid", gap: "0.4rem", marginBottom: "0.6rem" }}>
            <p className={styles.note} data-testid="free-ship-note">
              {pricing.freeShipGap > 0 ? `Add ${aud(pricing.freeShipGap)} more for free standard shipping.` : `You have free standard shipping (over ${aud(FREE_SHIPPING_THRESHOLD)}).`}
            </p>
            <div className={styles.freeBar} aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1, pricing.subtotal / FREE_SHIPPING_THRESHOLD)})` }} /></div>
          </div>
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {pricing.lines.map((l) => {
              const p = l.product;
              const colour = p?.colourways.find((c) => c.id === l.colourId);
              const max = p ? variantStock(p, l.colourId, l.optionId) : 0;
              return (
                <li key={l.key} className={styles.cartLine} data-testid={`cart-line-${l.productId}`}>
                  <div className={styles.mini}>{p && colour ? <Stage3D productId={p.id} form={p.form} colour={colour} depth={1} /> : null}</div>
                  <div>
                    <h3>{l.name}</h3>
                    <p className={styles.cartMeta}>{l.colourName}{l.optionLabel && l.optionLabel !== "Standard" ? ` · ${l.optionLabel}` : ""} · {aud(l.unitPrice)}</p>
                    {l.issue ? <p className={styles.warn} role="alert" data-testid="cart-issue">{l.issue}</p> : null}
                    <div className={styles.cartRow}>
                      <div className={ui.stepper} role="group" aria-label={`Quantity for ${l.name}`}>
                        <button type="button" aria-label={`Decrease ${l.name}`} onClick={() => setQty(l.index, l.qty - 1)}>−</button>
                        <output>{l.qty}</output>
                        <button type="button" aria-label={`Increase ${l.name}`} disabled={l.qty >= max} onClick={() => setQty(l.index, l.qty + 1)}>+</button>
                      </div>
                      <span className={ui.mono}>{aud(l.lineTotal)}</span>
                      <button type="button" className={ui.link} onClick={() => remove(l.index)}>Remove<span className={ui.srOnly}> {l.name}</span></button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <form className={styles.promoForm} onSubmit={applyCode} style={{ marginTop: "1.2rem" }} noValidate>
            <label className={ui.srOnly} htmlFor="promo-input">Promo code</label>
            <input id="promo-input" className={ui.input} value={code} onChange={(e) => { setCode(e.target.value); setError(""); }} placeholder="Promo code" autoComplete="off" aria-invalid={Boolean(error)} aria-describedby="promo-msg" data-testid="promo-input" />
            <button type="submit" className={ui.btn} data-testid="promo-apply">Apply</button>
          </form>
          <p id="promo-msg" role="status" className={error ? ui.error : ui.ok} style={{ marginTop: "0.5rem", minHeight: "1.2em" }} data-testid="promo-message">
            {error || (pricing.promo ? `${pricing.promo.code} applied: ${pricing.promo.description || "discount"}.` : pricing.promoError ?? "")}
          </p>
          {pricing.promo ? <button type="button" className={ui.link} onClick={() => patch((s) => ({ ...s, promoCode: null }))} data-testid="promo-remove">Remove {pricing.promo.code}</button> : null}
          {!pricing.promo && !error ? <p className={ui.hint}>Try VANTA10, WELCOME15 or FREESHIP.</p> : null}

          <fieldset className={styles.optGroup} style={{ marginTop: "1.2rem" }}>
            <legend>Shipping</legend>
            <label className={styles.radio}><input type="radio" name="ship" checked={method === "standard"} onChange={() => { onMethod("standard"); track("feature", "shipping-method"); }} data-testid="ship-standard" />
              <span>Standard (3 to 6 business days)<small>{pricing.subtotal - pricing.discount >= FREE_SHIPPING_THRESHOLD || pricing.promo?.type === "freeship" ? "Free" : aud(STANDARD_SHIPPING)}</small></span></label>
            <label className={styles.radio}><input type="radio" name="ship" checked={method === "express"} onChange={() => { onMethod("express"); track("feature", "shipping-method"); }} data-testid="ship-express" />
              <span>Express (1 to 2 business days)<small>{pricing.promo?.type === "freeship" ? aud(10) : aud(EXPRESS_SHIPPING)}</small></span></label>
          </fieldset>

          <div className={styles.sumRows} style={{ marginTop: "1.2rem" }} data-testid="cart-summary">
            <div><span>Subtotal ({pricing.itemCount} {pricing.itemCount === 1 ? "item" : "items"})</span><span className={ui.mono}>{aud(pricing.subtotal)}</span></div>
            {pricing.discount > 0 ? <div className={styles.discount}><span>Discount</span><span className={ui.mono}>−{aud(pricing.discount)}</span></div> : null}
            <div><span>Shipping</span><span className={ui.mono}>{pricing.shipping === 0 ? "Free" : aud(pricing.shipping)}</span></div>
            <div className={styles.total}><span>Total</span><span className={ui.mono} data-testid="cart-total">{aud(pricing.total)}</span></div>
            <p className={styles.note}>Includes {aud(pricing.gst)} GST. Prices in AUD.</p>
          </div>
        </>
      )}
    </Drawer>
  );
}
