"use client";

import { useState } from "react";
import { COVERAGE } from "../data";
import { cardOutcome, cartCount, pickupSlots, priceCart, validateAddress, validateCard } from "../pricing";
import type { Errors } from "../pricing";
import { placeOrder } from "../orders";
import { slotLabel } from "../time";
import { useApp } from "../ctx";
import { commit, patchUi, store, useUi } from "../store";
import { Field, Spinner } from "../ui/bits";
import { aud, cx } from "../../../_shared/format";
import { useNow } from "../../../_shared/hooks";
import s from "../ui/shared.module.css";
import m from "./menu.module.css";
import f from "./flow.module.css";

const SLOT_STEP = 15 * 60_000;

function SlotSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const now = useNow();
  const slots = now ? pickupSlots(Math.floor(now / SLOT_STEP) * SLOT_STEP) : [];
  return (
    <Field label="When">
      {(p) => (
        <select {...p} className={s.input} value={value} onChange={(e) => onChange(e.target.value)} data-testid="checkout-slot">
          <option value="asap">As soon as possible</option>
          {slots.map((ts) => (
            <option key={ts} value={String(ts)}>
              {slotLabel(ts)}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

export function Checkout() {
  const { track } = useApp();
  const ui = useUi();
  const state = store.use();
  const pricing = priceCart(state.cart, ui.mode, ui.promo);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [slot, setSlot] = useState("asap");
  const [street, setStreet] = useState("");
  const [suburb, setSuburb] = useState("");
  const [postcode, setPostcode] = useState("");
  const [addrNotes, setAddrNotes] = useState("");
  const [notes, setNotes] = useState("");
  const [payNow, setPayNow] = useState(true);
  const [cardNo, setCardNo] = useState("");
  const [cardName, setCardName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState("");

  const delivery = ui.mode === "delivery";
  const mustPayNow = delivery;
  const paying = mustPayNow || payNow;

  if (state.cart.length === 0) {
    return (
      <section className={f.page} aria-labelledby="co-h">
        <h1 id="co-h" className={f.title}>
          Checkout
        </h1>
        <div className={m.empty} data-testid="checkout-empty">
          <h3>Your cart is empty</h3>
          <p>Pick something from the menu first.</p>
          <button type="button" className={s.btn} onClick={() => patchUi({ tab: "menu" })}>
            Back to the menu
          </button>
        </div>
      </section>
    );
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const now = Date.now();
    const found: Errors = {};
    if (delivery) Object.assign(found, validateAddress({ street, suburb, postcode }));
    if (paying) {
      const ce = validateCard({ number: cardNo, name: cardName, expiry, cvc }, now);
      for (const k of Object.keys(ce)) found[`card-${k}`] = ce[k];
    }
    const contact = { name, phone, email };
    const probe = placeOrder(store.get(), { mode: ui.mode, slot: null, customer: contact, address: delivery ? { street, suburb, postcode, notes: addrNotes } : undefined, promo: ui.promo || undefined, notes, payNow: paying }, now);
    if (probe.errors) Object.assign(found, probe.errors);
    setErrors(found);
    setBanner("");
    if (Object.keys(found).length > 0) {
      setBanner("Please fix the highlighted fields.");
      return;
    }
    if (paying && cardOutcome(cardNo) === "declined") {
      setBusy(true);
      window.setTimeout(() => {
        setBusy(false);
        setErrors({ "card-number": "Your card was declined. Try another card." });
        setBanner("Payment failed. No money was taken (this is a demo).");
      }, 500 + Math.random() * 400);
      return;
    }
    setBusy(true);
    track("feature", "checkout");
    window.setTimeout(() => {
      const slotTs = slot === "asap" ? null : Number(slot);
      const result = commit(
        (st, at) => placeOrder(st, { mode: ui.mode, slot: slotTs, customer: contact, address: delivery ? { street, suburb, postcode, notes: addrNotes } : undefined, promo: ui.promo || undefined, notes, payNow: paying }, at),
        (r) => Boolean(r.order),
      );
      setBusy(false);
      if (result.order) {
        patchUi({ tab: "confirmed", orderId: result.order.id, promo: "" });
        track("complete", "order-placed");
      } else {
        setErrors(result.errors ?? {});
        setBanner(result.errors?.cart ?? "We couldn't place that order. Please check the details.");
      }
    }, 500 + Math.random() * 400);
  }

  return (
    <section className={f.page} aria-labelledby="co-h">
      <h1 id="co-h" className={f.title}>
        Check<em>out</em>
      </h1>
      <p className={f.sub}>{delivery ? "Delivery across the Inner West." : "Pickup from Ember & Olive, 41 Darley Lane, Newtown."}</p>
      <form className={f.cols} onSubmit={submit} noValidate>
        <div style={{ display: "grid", gap: "1rem", minWidth: 0 }}>
          <div className={f.card}>
            <h2>Your details</h2>
            <div className={s.grid2}>
              <Field label="Full name" error={errors.name}>
                {(p) => <input {...p} className={s.input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" data-testid="checkout-name" />}
              </Field>
              <Field label="Mobile" error={errors.phone}>
                {(p) => <input {...p} className={s.input} value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" inputMode="tel" placeholder="02 5550 0123" data-testid="checkout-phone" />}
              </Field>
            </div>
            <Field label="Email" error={errors.email} hint="We send the receipt here.">
              {(p) => <input {...p} className={s.input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com.au" data-testid="checkout-email" />}
            </Field>
            <div className={f.radioRow} role="group" aria-label="Order type">
              {(["pickup", "delivery"] as const).map((mode) => (
                <button key={mode} type="button" className={cx(s.chip, ui.mode === mode && s.chipOn)} aria-pressed={ui.mode === mode} onClick={() => patchUi({ mode })}>
                  {mode === "pickup" ? "Pickup" : "Delivery"}
                </button>
              ))}
            </div>
            <SlotSelect value={slot} onChange={setSlot} />
            <Field label="Notes for the kitchen" hint="Optional.">
              {(p) => <textarea {...p} className={s.input} value={notes} maxLength={200} onChange={(e) => setNotes(e.target.value)} data-testid="checkout-notes" />}
            </Field>
          </div>

          {delivery && (
            <div className={f.card}>
              <h2>Delivery address</h2>
              <Field label="Street address" error={errors.street}>
                {(p) => <input {...p} className={s.input} value={street} onChange={(e) => setStreet(e.target.value)} autoComplete="address-line1" placeholder="14 King Street" data-testid="checkout-street" />}
              </Field>
              <div className={s.grid2}>
                <Field label="Suburb" error={errors.suburb} hint="Inner West suburbs only.">
                  {(p) => <input {...p} className={s.input} value={suburb} onChange={(e) => setSuburb(e.target.value)} list="eo-suburbs" autoComplete="address-level2" data-testid="checkout-suburb" />}
                </Field>
                <Field label="Postcode" error={errors.postcode}>
                  {(p) => <input {...p} className={s.input} value={postcode} onChange={(e) => setPostcode(e.target.value)} inputMode="numeric" maxLength={4} autoComplete="postal-code" data-testid="checkout-postcode" />}
                </Field>
              </div>
              <datalist id="eo-suburbs">
                {Object.keys(COVERAGE).map((k) => (
                  <option key={k} value={k.replace(/\b\w/g, (c) => c.toUpperCase())} />
                ))}
              </datalist>
              <Field label="Delivery notes">
                {(p) => <input {...p} className={s.input} value={addrNotes} onChange={(e) => setAddrNotes(e.target.value)} placeholder="Unit 3, ring the buzzer" />}
              </Field>
            </div>
          )}

          <div className={f.card}>
            <h2>Payment</h2>
            {!mustPayNow && (
              <div className={f.radioRow} role="group" aria-label="When would you like to pay?">
                <button type="button" className={cx(s.chip, payNow && s.chipOn)} aria-pressed={payNow} onClick={() => setPayNow(true)}>
                  Pay now by card
                </button>
                <button type="button" className={cx(s.chip, !payNow && s.chipOn)} aria-pressed={!payNow} onClick={() => setPayNow(false)} data-testid="pay-later">
                  Pay at pickup
                </button>
              </div>
            )}
            {paying ? (
              <>
                <div className={f.cardNums}>
                  <Field label="Card number" error={errors["card-number"]}>
                    {(p) => <input {...p} className={s.input} value={cardNo} onChange={(e) => setCardNo(e.target.value)} inputMode="numeric" autoComplete="cc-number" placeholder="4242 4242 4242 4242" data-testid="card-number" />}
                  </Field>
                  <Field label="Expiry (MM/YY)" error={errors["card-expiry"]}>
                    {(p) => <input {...p} className={s.input} value={expiry} onChange={(e) => setExpiry(e.target.value)} autoComplete="cc-exp" placeholder="12/30" data-testid="card-expiry" />}
                  </Field>
                  <Field label="CVC" error={errors["card-cvc"]}>
                    {(p) => <input {...p} className={s.input} value={cvc} onChange={(e) => setCvc(e.target.value)} inputMode="numeric" autoComplete="cc-csc" maxLength={4} data-testid="card-cvc" />}
                  </Field>
                </div>
                <Field label="Name on card" error={errors["card-name"]}>
                  {(p) => <input {...p} className={s.input} value={cardName} onChange={(e) => setCardName(e.target.value)} autoComplete="cc-name" data-testid="card-name" />}
                </Field>
                <p className={f.testCards}>
                  Test cards: <code>4242 4242 4242 4242</code> succeeds, <code>4000 0000 0000 0002</code> is declined.
                </p>
              </>
            ) : (
              <p className={s.hint}>Pay when you collect. The kitchen will still start your order straight away.</p>
            )}
            <p className={f.demoNote}>Demo only: no payment is taken.</p>
          </div>
        </div>

        <aside className={cx(f.card, f.sticky)} aria-label="Order summary">
          <h2>Order summary</h2>
          <ul className={f.sum}>
            {state.cart.map((l) => (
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
            <div>
              <dt>Subtotal ({cartCount(state.cart)} items)</dt>
              <dd>{aud(pricing.subtotal)}</dd>
            </div>
            {pricing.discount > 0 && (
              <div>
                <dt>{pricing.promoLabel}</dt>
                <dd>&minus;{aud(pricing.discount)}</dd>
              </div>
            )}
            {delivery && (
              <div>
                <dt>Delivery</dt>
                <dd>{pricing.deliveryFee === 0 ? "Free" : aud(pricing.deliveryFee)}</dd>
              </div>
            )}
            <div className={m.grand}>
              <dt>Total</dt>
              <dd>{aud(pricing.total)}</dd>
            </div>
          </dl>
          <p className={m.gstNote}>Includes GST of {aud(pricing.gst)}.</p>
          {banner && (
            <p className={m.warnBox} role="alert" data-testid="checkout-error">
              {banner}
            </p>
          )}
          <button type="submit" className={cx(s.btn, s.ember, s.block)} disabled={busy} data-testid="checkout-submit">
            {busy ? (
              <>
                <Spinner label="Processing" /> Processing&hellip;
              </>
            ) : (
              `Place order · ${aud(pricing.total)}`
            )}
          </button>
          <button type="button" className={s.link} onClick={() => patchUi({ tab: "menu" })}>
            Back to the menu
          </button>
        </aside>
      </form>
    </section>
  );
}
