"use client";

import { useState } from "react";
import { commit, patchUi, store, update, useUi } from "../store";
import { cartCount, priceCart, removeLine, setLineQty } from "../pricing";
import { DELIVERY_FEE, FREE_DELIVERY_OVER, MIN_DELIVERY } from "../data";
import { useApp } from "../ctx";
import { Modal } from "../ui/Modal";
import { Field } from "../ui/bits";
import { aud, cx } from "../../../_shared/format";
import s from "../ui/shared.module.css";
import m from "./menu.module.css";

export function CartDrawer() {
  const { track } = useApp();
  const ui = useUi();
  const state = store.use();
  const [code, setCode] = useState(ui.promo);
  const [promoMsg, setPromoMsg] = useState("");
  const [stockMsg, setStockMsg] = useState("");
  const pricing = priceCart(state.cart, ui.mode, ui.promo);
  const count = cartCount(state.cart);
  const close = () => patchUi({ cartOpen: false });
  const blocked = ui.mode === "delivery" && pricing.minDeliveryShort > 0;

  function applyPromo() {
    const trimmed = code.trim();
    if (!trimmed) {
      patchUi({ promo: "" });
      setPromoMsg("");
      return;
    }
    const test = priceCart(state.cart, ui.mode, trimmed);
    if (test.promoError) {
      setPromoMsg(test.promoError);
      return;
    }
    patchUi({ promo: trimmed.toUpperCase() });
    setCode(trimmed.toUpperCase());
    setPromoMsg("");
    track("feature", "promo-code");
  }

  function changeQty(id: string, qty: number) {
    const r = commit((st) => setLineQty(st, id, qty), () => true);
    setStockMsg(r.error ?? "");
  }

  return (
    <Modal
      title="Your order"
      onClose={close}
      drawer
      testId="cart-drawer"
      footer={
        count > 0 ? (
          <button
            type="button"
            className={cx(s.btn, s.ember, s.block)}
            disabled={blocked}
            onClick={() => patchUi({ cartOpen: false, tab: "checkout" })}
            data-testid="cart-checkout"
          >
            Checkout &middot; {aud(pricing.total)}
          </button>
        ) : (
          <button type="button" className={cx(s.btn, s.block)} onClick={() => patchUi({ cartOpen: false, tab: "menu" })}>
            Browse the menu
          </button>
        )
      }
    >
      <div aria-live="polite" className={s.sr} data-testid="cart-live">
        {count} {count === 1 ? "item" : "items"} in your cart, total {aud(pricing.total)}
      </div>

      {count === 0 ? (
        <div className={m.empty} data-testid="cart-empty">
          <h3>Nothing here yet</h3>
          <p>Add a few plates from the fire and they will show up here.</p>
        </div>
      ) : (
        <>
          <div className={m.modeRow} role="group" aria-label="How would you like it?">
            {(["pickup", "delivery"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                className={cx(s.chip, ui.mode === mode && s.chipOn)}
                aria-pressed={ui.mode === mode}
                onClick={() => patchUi({ mode })}
                data-testid={`mode-${mode}`}
              >
                {mode === "pickup" ? "Pickup" : "Delivery"}
              </button>
            ))}
          </div>

          <ul className={m.lines} style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {state.cart.map((line) => (
              <li key={line.id} className={m.line} data-testid={`cart-line-${line.id}`}>
                <div className={m.lineTop}>
                  <span>{line.name}</span>
                  <span>{aud(line.unit * line.qty)}</span>
                </div>
                {(line.choice || line.extras.length > 0 || line.diet.length > 0 || line.note) && (
                  <p className={m.lineMeta}>{[line.choice, ...line.extras, ...line.diet, line.note && `Note: ${line.note}`].filter(Boolean).join(" · ")}</p>
                )}
                <div className={m.lineActions}>
                  <div className={m.qty} role="group" aria-label={`Quantity of ${line.name}`}>
                    <button type="button" className={m.qtyBtn} aria-label={`Fewer ${line.name}`} onClick={() => changeQty(line.id, line.qty - 1)}>
                      &minus;
                    </button>
                    <span className={m.qtyNum}>{line.qty}</span>
                    <button type="button" className={m.qtyBtn} aria-label={`More ${line.name}`} onClick={() => changeQty(line.id, line.qty + 1)}>
                      +
                    </button>
                  </div>
                  <button type="button" className={s.link} onClick={() => patchUi({ cartOpen: false, dishId: line.dishId, editLineId: line.id })}>
                    Edit
                  </button>
                  <button type="button" className={s.link} onClick={() => update((st) => removeLine(st, line.id))} data-testid={`cart-remove-${line.id}`}>
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {stockMsg && (
            <p className={m.warnBox} role="alert">
              {stockMsg}
            </p>
          )}

          <div className={m.promoRow}>
            <Field label="Promo code" error={promoMsg} hint="Try EMBER10 for 10% off.">
              {(p) => <input {...p} className={s.input} value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" data-testid="promo-input" />}
            </Field>
            <button type="button" className={s.btn} onClick={applyPromo} data-testid="promo-apply">
              Apply
            </button>
          </div>

          <dl className={m.totals}>
            <div>
              <dt>Subtotal</dt>
              <dd>{aud(pricing.subtotal)}</dd>
            </div>
            {pricing.discount > 0 && (
              <div data-testid="cart-discount">
                <dt>{pricing.promoLabel ?? "Promo"}</dt>
                <dd>&minus;{aud(pricing.discount)}</dd>
              </div>
            )}
            {ui.mode === "delivery" && (
              <div>
                <dt>Delivery</dt>
                <dd>{pricing.deliveryFee === 0 ? "Free" : aud(pricing.deliveryFee)}</dd>
              </div>
            )}
            <div className={m.grand}>
              <dt>Total</dt>
              <dd data-testid="cart-total">{aud(pricing.total)}</dd>
            </div>
          </dl>
          <p className={m.gstNote}>Includes GST of {aud(pricing.gst)}.</p>
          {ui.mode === "delivery" && pricing.minDeliveryShort > 0 && (
            <p className={m.warnBox} role="alert">
              Delivery has a {aud(MIN_DELIVERY)} minimum. Add {aud(pricing.minDeliveryShort)} more, or switch to pickup.
            </p>
          )}
          {ui.mode === "delivery" && pricing.minDeliveryShort === 0 && pricing.freeDeliveryAway > 0 && (
            <p className={m.okBox}>
              Spend {aud(pricing.freeDeliveryAway)} more for free delivery (usually {aud(DELIVERY_FEE)} under {aud(FREE_DELIVERY_OVER)}).
            </p>
          )}
        </>
      )}
    </Modal>
  );
}
